import Razorpay from 'razorpay';

let cachedConfig;

export const getRazorpayConfig = () => {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) return null;

    if (!cachedConfig || cachedConfig.keyId !== keyId || cachedConfig.keySecret !== keySecret) {
        cachedConfig = {
            keyId,
            keySecret,
            client: new Razorpay({ key_id: keyId, key_secret: keySecret })
        };
    }

    return cachedConfig;
};
