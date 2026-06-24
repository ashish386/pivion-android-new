import React, {useCallback, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/Ionicons';
import {useAssignmentStore} from '../../store/assignmentStore';
import {AssignmentStackParamList} from '../../types';
import {useTheme} from '../../theme/useTheme';
import {AppColors} from '../../theme/colors';

type Props = NativeStackScreenProps<
  AssignmentStackParamList,
  'AssignmentDetail'
>;

// ─── Helpers ────────────────────────────────────────────────────────────────

function InfoRow({
  icon,
  label,
  value,
  styles,
  C,
}: {
  icon: string;
  label: string;
  value: string;
  styles: ReturnType<typeof makeStyles>;
  C: AppColors;
}) {
  return (
    <View style={styles.infoRow}>
      <Icon name={icon} size={18} color={C.primary} />
      <View style={styles.infoText}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

// ─── Screen ─────────────────────────────────────────────────────────────────

export default function AssignmentDetailScreen({route}: Props) {
  const {assignmentId} = route.params;
  const C = useTheme();
  const styles = useMemo(() => makeStyles(C), [C]);

  const assignments = useAssignmentStore(s => s.assignments);
  const courseAssignments = useAssignmentStore(s => s.courseAssignments);
  const submitAssignment = useAssignmentStore(s => s.submitAssignment);

  // Check both the global list (Test Series tab) and the per-course list
  // (CourseContentScreen) so navigation from either path works.
  const assignment =
    assignments.find(a => a.id === assignmentId) ??
    courseAssignments.find(a => a.id === assignmentId);

  // Upload state
  const [selectedFile, setSelectedFile] = useState<{
    uri: string;
    name: string;
    type: string;
  } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const handleDownload = useCallback(async (url: string) => {
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    } else {
      Alert.alert('Error', 'Cannot open this file URL.');
    }
  }, []);

  const handlePickFile = useCallback(async () => {
    try {
      const result = await DocumentPicker.pickSingle({
        type: [DocumentPicker.types.pdf, DocumentPicker.types.docx],
      });
      setSelectedFile({
        uri: result.uri,
        name: result.name ?? 'file',
        type: result.type ?? 'application/octet-stream',
      });
    } catch (e) {
      if (!DocumentPicker.isCancel(e)) {
        Alert.alert('Error', 'Could not open file picker. Please try again.');
      }
    }
  }, []);

  const handleUpload = useCallback(async () => {
    if (!selectedFile || !assignment) {
      return;
    }
    setUploading(true);
    const ok = await submitAssignment(
      assignment.id,
      selectedFile.uri,
      selectedFile.name,
      selectedFile.type,
    );
    setUploading(false);
    if (ok) {
      setUploadSuccess(true);
      setSelectedFile(null);
      Alert.alert('Success', 'Your assignment has been submitted for review.');
    } else {
      Alert.alert('Upload Failed', 'Please check your connection and try again.');
    }
  }, [selectedFile, assignment, submitAssignment]);

  if (!assignment) {
    return (
      <View style={styles.center}>
        <Icon name="alert-circle-outline" size={48} color={C.error} />
        <Text style={styles.notFoundText}>Assignment not found.</Text>
      </View>
    );
  }

  const overdue = new Date(assignment.dueDate) < new Date();
  const canSubmit =
    assignment.status === 'NOT_SUBMITTED' && !uploadSuccess;

  // Status badge config
  const statusConfig = {
    NOT_SUBMITTED: {label: 'Not Submitted', bg: C.statusNotSubmittedBg, text: C.statusNotSubmitted},
    PENDING_REVIEW: {label: 'Pending Review', bg: C.statusPendingBg, text: C.statusPending},
    CHECKED: {label: 'Checked', bg: C.statusCheckedBg, text: C.statusChecked},
  };
  const statusCfg = statusConfig[assignment.status];

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      {/* ── Header card ─────────────────────────────────────────── */}
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View style={styles.headerIconBox}>
            <Icon name="document-text" size={28} color={C.primary} />
          </View>
          <View
            style={[styles.statusBadge, {backgroundColor: statusCfg.bg}]}>
            <Text style={[styles.statusText, {color: statusCfg.text}]}>
              {statusCfg.label}
            </Text>
          </View>
        </View>
        <Text style={styles.title}>{assignment.title}</Text>
        <Text style={styles.courseName}>
          {assignment.subject} · {assignment.courseName}
        </Text>
      </View>

      {/* ── Info rows ──────────────────────────────────────────── */}
      <View style={styles.infoCard}>
        <InfoRow
          icon="person-outline"
          label="Teacher"
          value={assignment.teacherName}
          styles={styles}
          C={C}
        />
        <View style={styles.divider} />
        <InfoRow
          icon="calendar-outline"
          label="Due Date"
          value={`${new Date(assignment.dueDate).toLocaleDateString('en-IN', {
            weekday: 'short',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}${overdue ? '  (Overdue)' : ''}`}
          styles={styles}
          C={C}
        />
      </View>

      {/* ── Description ────────────────────────────────────────── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Description</Text>
        <Text style={styles.descText}>{assignment.description}</Text>
      </View>

      {/* ── Download assignment file ────────────────────────────── */}
      {assignment.fileUrl ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Assignment File</Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.8}
            onPress={() => handleDownload(assignment.fileUrl!)}>
            <Icon name="download-outline" size={20} color="#fff" />
            <Text style={styles.primaryBtnText}>Download Assignment</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* ── Submit section (only when NOT_SUBMITTED) ────────────── */}
      {canSubmit && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Submit Your Work</Text>
          <Text style={styles.uploadHint}>
            Only PDF or DOCX files are accepted.
          </Text>

          <TouchableOpacity
            style={styles.pickFileBtn}
            activeOpacity={0.8}
            onPress={handlePickFile}>
            <Icon name="folder-open-outline" size={20} color={C.primary} />
            <Text style={styles.pickFileBtnText}>
              {selectedFile ? selectedFile.name : 'Choose File'}
            </Text>
          </TouchableOpacity>

          {selectedFile && (
            <TouchableOpacity
              style={[styles.primaryBtn, uploading && styles.btnDisabled]}
              activeOpacity={0.8}
              disabled={uploading}
              onPress={handleUpload}>
              {uploading ? (
                <>
                  <ActivityIndicator color="#fff" size="small" />
                  <Text style={styles.primaryBtnText}>Uploading…</Text>
                </>
              ) : (
                <>
                  <Icon name="cloud-upload-outline" size={20} color="#fff" />
                  <Text style={styles.primaryBtnText}>Upload Submission</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* ── Pending / Checked state message ─────────────────────── */}
      {assignment.status === 'PENDING_REVIEW' && (
        <View style={styles.statusMessage}>
          <Icon name="time-outline" size={20} color={C.primary} />
          <Text style={[styles.statusMsgText, {color: C.primary}]}>
            Your submission is under review.
          </Text>
        </View>
      )}

      {assignment.status === 'CHECKED' && (
        <View style={[styles.statusMessage, {backgroundColor: C.successBg}]}>
          <Icon name="checkmark-circle-outline" size={20} color={C.successDark} />
          <Text style={[styles.statusMsgText, {color: C.successDark}]}>
            This assignment has been evaluated. Check My Submissions for your
            marks.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

function makeStyles(C: AppColors) {
  return StyleSheet.create({
    scroll: {flex: 1, backgroundColor: C.background},
    content: {padding: 16, paddingBottom: 40},
    center: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: C.background,
    },
    notFoundText: {fontSize: 16, color: C.error, marginTop: 12},

    // Header card
    headerCard: {
      backgroundColor: C.cardBg,
      borderRadius: 16,
      padding: 20,
      marginBottom: 12,
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.08,
      shadowRadius: 3,
    },
    headerTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 14,
    },
    headerIconBox: {
      width: 52,
      height: 52,
      borderRadius: 14,
      backgroundColor: C.primaryBg,
      justifyContent: 'center',
      alignItems: 'center',
    },
    statusBadge: {paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20},
    statusText: {fontSize: 12, fontWeight: '700'},
    title: {
      fontSize: 20,
      fontWeight: '800',
      color: C.textPrimary,
      marginBottom: 6,
      lineHeight: 28,
    },
    courseName: {fontSize: 14, color: C.primary, fontWeight: '500'},

    // Info card
    infoCard: {
      backgroundColor: C.cardBg,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.08,
      shadowRadius: 3,
    },
    infoRow: {flexDirection: 'row', alignItems: 'flex-start', gap: 12},
    infoText: {flex: 1},
    infoLabel: {fontSize: 11, color: C.textTertiary, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5},
    infoValue: {fontSize: 14, color: C.textPrimary, fontWeight: '500', marginTop: 2},
    divider: {height: 1, backgroundColor: C.divider, marginVertical: 12},

    // Generic section
    section: {
      backgroundColor: C.cardBg,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      elevation: 2,
      shadowColor: '#000',
      shadowOffset: {width: 0, height: 1},
      shadowOpacity: 0.08,
      shadowRadius: 3,
    },
    sectionTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: C.textPrimary,
      marginBottom: 10,
    },
    descText: {fontSize: 14, color: C.textSecondary, lineHeight: 22},

    // Buttons
    primaryBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: C.primary,
      borderRadius: 12,
      paddingVertical: 14,
    },
    primaryBtnText: {fontSize: 15, fontWeight: '700', color: '#fff'},
    btnDisabled: {opacity: 0.6},

    pickFileBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      borderWidth: 2,
      borderColor: C.primary,
      borderStyle: 'dashed',
      borderRadius: 12,
      paddingVertical: 16,
      paddingHorizontal: 16,
      marginBottom: 12,
    },
    pickFileBtnText: {fontSize: 14, color: C.primary, fontWeight: '600', flex: 1},
    uploadHint: {fontSize: 12, color: C.textTertiary, marginBottom: 12},

    // Status messages
    statusMessage: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      backgroundColor: C.primaryBg,
      borderRadius: 12,
      padding: 14,
      marginBottom: 12,
    },
    statusMsgText: {fontSize: 13, fontWeight: '500', flex: 1, lineHeight: 20},
  });
}
