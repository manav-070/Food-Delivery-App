import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
    },
    mobile: {
        type: Number,
        required: true
    },
    role: {
        type: String,
        anum: ['user', 'owner', 'deliveryBoy'],
        required: true
    },
    resetotp : {
        type : String
    },
    isOtpVerify : {
        type : Boolean,
        default : false
    },
    otpExpires : {
        type : Date,

    }
}, { timestamps: true })

const User = mongoose.model('User', userSchema)

export default User