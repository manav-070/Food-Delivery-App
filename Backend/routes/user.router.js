import express from 'express'
import { getCurrentUser } from '../controllers/user.controller.js';
import { getCityFromCoordinates } from '../controllers/location.controller.js';
import { isAuth } from '../middlewares/isAuth.js';

const userRouter = express.Router();


userRouter.get("/current",isAuth,getCurrentUser)
userRouter.post("/reverse-geocode",isAuth,getCityFromCoordinates)


export default userRouter;