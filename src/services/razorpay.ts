import {DeviceEventEmitter, NativeModules} from 'react-native';

const RNRazorpayCheckout = NativeModules.RNRazorpayCheckout;

export interface RazorpayOptions {
  description?: string;
  image?: string;
  currency: string;
  key: string;
  amount: string;
  order_id?: string;
  name: string;
  prefill?: {
    email?: string;
    contact?: string;
    name?: string;
  };
  theme?: {
    color?: string;
  };
}

export interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
}

export interface RazorpayError {
  code: number;
  description: string;
}

// react-native-razorpay uses DeviceEventEmitter on Android, but its JS wrapper
// creates NativeEventEmitter(NativeModules.RazorpayEventEmitter) which is undefined
// (the module is registered as RNRazorpayCheckout, not RazorpayEventEmitter).
// In RN 0.73+ this breaks event delivery. We bypass it by subscribing directly.
export function openRazorpay(options: RazorpayOptions): Promise<RazorpaySuccess> {
  return new Promise<RazorpaySuccess>((resolve, reject) => {
    const successSub = DeviceEventEmitter.addListener(
      'Razorpay::PAYMENT_SUCCESS',
      (data: RazorpaySuccess) => {
        successSub.remove();
        errorSub.remove();
        resolve(data);
      },
    );
    const errorSub = DeviceEventEmitter.addListener(
      'Razorpay::PAYMENT_ERROR',
      (data: RazorpayError) => {
        successSub.remove();
        errorSub.remove();
        reject(data);
      },
    );
    RNRazorpayCheckout.open(options);
  });
}
