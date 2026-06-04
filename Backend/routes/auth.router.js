import express from 'express'
import { googleAuth, resetpass, sendOtp, signin, signout, signup, verifyotp } from '../controllers/auth.controller.js';

const authRouter = express.Router();

authRouter.post("/signup",signup)
authRouter.post("/signin",signin)
authRouter.post("/send-otp",sendOtp)
authRouter.post("/verify",verifyotp)
authRouter.post("/reset-pass",resetpass)
authRouter.get("/signout",signout)
authRouter.post("/googleauth",googleAuth)

export default authRouter;