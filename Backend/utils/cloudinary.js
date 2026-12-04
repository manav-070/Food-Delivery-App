import { v2 as cloudinary } from 'cloudinary'
import fs from 'fs'
import path from 'path'

const cleanEnvValue = (value) => (value || '').replace(/['"]/g, '').trim()
let isCloudinaryDisabled = false

const uploadOnCloudnary = async (file) => {
    const baseUrl = cleanEnvValue(process.env.RENDER_EXTERNAL_URL) ||
        `http://localhost:${process.env.PORT || 8000}`
    const fallbackUrl = `${baseUrl.replace(/\/+$/, '')}/public/${encodeURIComponent(path.basename(file))}`

    if (isCloudinaryDisabled) {
        return fallbackUrl
    }

    const cloudName = cleanEnvValue(process.env.CLOUDINARY_CLOUD_NAME || process.env.CLOUD_NAME).toLowerCase();
    const apiKey = cleanEnvValue(process.env.CLOUDINARY_API_KEY || process.env.CLOUD_APIKEY);
    const apiSecret = cleanEnvValue(process.env.CLOUDINARY_API_SECRET || process.env.CLOUD_APISECRET);

    if (!cloudName || !/^[a-z0-9-]+$/.test(cloudName) || !apiKey || !apiSecret) {
        console.log('Cloudinary config missing. Falling back to local image URL.');
        return fallbackUrl;
    }

    cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret
    });

    try {
        const result = await cloudinary.uploader.upload(file)

        if (fs.existsSync(file)) {
            fs.unlinkSync(file);
        }

        return result.secure_url;

    } catch (error) {
            if (error?.http_code === 401 && /cloud_name/i.test(error?.message || '')) {
                isCloudinaryDisabled = true
                console.log('Invalid Cloudinary cloud_name. Set the correct value in .env (CLOUD_NAME or CLOUDINARY_CLOUD_NAME).');
            } else {
                console.log(error)
            }
         return fallbackUrl;
    }
} 

export default uploadOnCloudnary;