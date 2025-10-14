declare module 'react-native-razorpay' {
  const RazorpayCheckout: {
    open(options: any): Promise<any>;
    close(): void;
  };
  export default RazorpayCheckout;
}
