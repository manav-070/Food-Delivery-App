import Shop from "../models/shop.model.js";
import uploadOnCloudnary from "../utils/cloudinary.js";
import { attachRatingsToShopItems, attachRatingsToMultipleShops } from "./item.controller.js";

export const createEditShop = async (req, res) => {
    try {
        const { name, city, state, address } = req.body;
        let shop = await Shop.findOne({ owner: req.userId });

        let image = shop ? shop.image : null;

        if (req.file) {
            image = await uploadOnCloudnary(req.file.path)
            if (!image) {
                return res.status(500).json({ message: "Image upload failed." })
            }
        } else if (!shop) {
            return res.status(400).json({ message: "Shop image is required." })
        }

        if (!shop) {
            shop = await Shop.create({
                name, city, state, address, image, owner: req.userId
            })
        } else {
            shop = await Shop.findByIdAndUpdate(shop._id, {
                name, city, state, address, image, owner: req.userId
            }, { returnDocument: 'after' })
        }

        await shop.populate("owner items")
        const enrichedShop = await attachRatingsToShopItems(shop);
        return res.status(200).json(enrichedShop)
    } catch (error) {
        return res.status(500).json({ message: `create shop error ${error}` })
    }
}

export const getShop = async (req,res) => {
    try {
        const shop = await Shop.findOne({owner:req.userId}).populate("owner items")

        if(!shop){
           return res.status(404).json({ message: "Shop not found." });
        }

        const enrichedShop = await attachRatingsToShopItems(shop);
        return res.status(200).json(enrichedShop)
    } catch (error) {
         return res.status(500).json({message: `Error occurs ${error}`})
    }
}

export const getShopByCity = async (req,res) => {
    try {
        const {city} = req.params;

        const qCity = String(city || '').trim();

        // Use a case-insensitive partial match to handle variations like extra words
        const regex = new RegExp(qCity, 'i');

        const shops = await Shop.find({
            city: { $regex: regex }
        }).populate('items')

        console.log(`getShopByCity: searched='${qCity}', found=${shops?.length || 0}`)

        if(!shops || shops.length === 0){
           return res.status(404).json({ message: "Shop not found." });
        }

        const enrichedShops = await attachRatingsToMultipleShops(shops);
        return res.status(200).json(enrichedShops)
    } catch (error) {
        return res.status(500).json({message: `Error occurs ${error}`})
    }
}




