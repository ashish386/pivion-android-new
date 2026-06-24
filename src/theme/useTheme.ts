import {useColorScheme} from 'react-native';
import {AppColors, Colors} from './colors';

/**
 * Returns the correct color palette based on the device color scheme.
 * The returned object is a stable module-level reference, so useMemo
 * downstream will only recompute when the scheme actually changes.
 */
export function useTheme(): AppColors {
  const scheme = useColorScheme();
  return scheme === 'dark' ? Colors.dark : Colors.light;
}
