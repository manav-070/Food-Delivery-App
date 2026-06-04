import User from "../models/user.model.js";
import bcrypt from 'bcryptjs'
import getToken from "../utils/token.js";
import { sendOtpMail } from "../utils/mail.js";

export const signup = async (req, res) => {
    try {
        const { fullName, email, password, mobile, role } = req.body;
        let user = await User.findOne({ email })

        if (user) {
            return res.status(400).json({ message: "user already exists" })
        }
        if (password.length < 6) {
            return res.status(400).json({ message: "password must be at least 6 characters" })
        }
        if (mobile.length < 10) {
            return res.status(400).json({ message: "mobile no must be 10 numbers" })
        }

        const hashpassword = await bcrypt.hash(password, 10);
        user = await User.create({
            fullName,
            email,
            role,
            password: hashpassword,
            mobile
        })

        const token = await getToken(user._id);
        res.cookie("token", token, {
            secure: false,
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000,
            httpOnly: true,
        })

        return res.status(200).json(user);

    } catch (error) {
        return res.status(500).json("signup error");
    }
}

export const signin = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email })

        if (!user) {
            return res.status(400).json({ message: "User does not exist" })
        }

        if (!user.password) {
            return res.status(400).json({ message: "This account uses Google sign-in. Please continue with Google." })
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Password is not match" });
        }

        const token = await getToken(user._id);
        res.cookie("token", token, {
            secure: false,
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000,
            httpOnly: true,
        })

        return res.status(200).json(user);

    } catch (error) {
        console.log("signin error", error);
        return res.status(500).json({ message: "Signin failed on the server" });
    }
}

export const signout = async (req, res) => {

    try {
        res.clearCookie("token");
        return res.status(200).json({ message: "logout succesfully." })
    } catch (error) {
        return res.status(400).json(`sign out error ${error}`)
    }
}

export const sendOtp = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(400).json({ message: "user does not exist" })
        }

        const otp = Math.floor(1000 + Math.random() * 9000).toString()
        user.resetotp = otp;
        user.otpExpires = Date.now() + 5 * 60 * 1000;
        user.isOtpVerify = false;
        await user.save()
        sendOtpMail(email, otp)
        return res.status(200).json({
            message: "Otp Send Successfully."
        })


    } catch (error) {
        return res.status(400).json(
            `send otp error ${error}`
        )
    }
}

export const verifyotp = async (req, res) => {
    try {
        const { email, otp } = req.body;
        const user = await User.findOne({ email })

        if (!user || user.resetotp != otp || user.otpExpires < Date.now()) {
            return res.status(400).json({ message: "invalid Otp." })
        }

        user.isOtpVerify = true;
        user.resetotp = undefined;
        user.otpExpires = undefined;
        await user.save()
        return res.status(200).json({ message: "otp verified successfully" })
    } catch (error) {
        return res.status(500).json(
            `send otp error ${error}`
        )
    }
}

export const resetpass = async (req, res) => {
    try {
        const { email, newpassword } = req.body;
        const user = await User.findOne({ email })

        if (!user || !user.isOtpVerify) {
            return res.status(400).json({ message: "user verification required" })
        }

        //check otp is expired or not 

        const hashpassword = await bcrypt.hash(newpassword, 10);
        user.password = hashpassword;
        user.isOtpVerify = false;
        await user.save();

        return res.status(200).json({ message: "Password change Successfully." })

    } catch (error) {
        return res.status(500).json(
            `send reset error ${error}`
        )
    }
}

export const googleAuth = async (req, res) => {
    try {
        const { fullName, email, mobile, role } = req.body
        let user = await User.findOne({ email })
        if (!user) {
            user = await User.create({
                fullName, email, mobile, role
            })
        }

        const token = await getToken(user._id);
        res.cookie("token", token, {
            secure: false,
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60 * 1000,
            httpOnly: true,
        })

        return res.status(200).json(user);
    } catch (error) {
        return res.status(500).json(
            `google auth  ${error}`
        )
    }
}
