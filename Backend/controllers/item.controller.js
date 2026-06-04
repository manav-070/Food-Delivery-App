import Item from "../models/item.model.js";
import Shop from "../models/shop.model.js";
import Order from "../models/order.model.js";
import uploadOnCloudnary from "../utils/cloudinary.js";


export const addItem = async (req, res) => {
    try {

        const { name, category, foodType, price } = req.body;

        let image;
        if (req.file) {
            image = await uploadOnCloudnary(req.file.path)
        }

        const shop = await Shop.findOne({ owner: req.userId }).populate("items")

        if (!shop) {
            return res.status(500).json({ messege: `shop not found.` })
        }

        const item = await Item.create({
            name, category, foodType, price, image, shop: shop._id
        })

        shop.items = shop.items || [];
        shop.items.push(item._id);
        await shop.save();
        await shop.populate("owner items")

        const updatedShop = await Shop.findById(shop._id).populate("owner items")
        const enrichedShop = await attachRatingsToShopItems(updatedShop);

        return res.status(200).json(enrichedShop);

    } catch (error) {
        return res.status(500).json({ messege: `error found ${error}` })
    }
}

export const editItem = async (req, res) => {
    try {
        const itemId = req.params.itemId;
        const { name, category, foodType, price } = req.body;
        const updateData = { name, category, foodType, price };

        if (req.file) {
            const image = await uploadOnCloudnary(req.file.path);
            updateData.image = image;
        }

        const item = await Item.findByIdAndUpdate(itemId, updateData, { returnDocument: 'after' })

        if (!item) {
            return res.status(500).json({ messege: `Item not Found.` })
        }

        const enrichedItem = await attachRatingsToItems(item);
        return res.status(200).json(enrichedItem);

    } catch (error) {
        return res.status(500).json({ messege: `error found ${error}` })
    }
}

export const deleteItem = async (req, res) => {
    try {
        const itemId = req.params.itemId;

        const item = await Item.findByIdAndDelete(itemId);

        if (!item) {
            return res.status(500).json({ messege: `Item not Found.` })
        }

        const shop = await Shop.findOne({ owner: req.userId });
        shop.items = shop.items.filter(i => String(i) !== String(item._id));

        await shop.save()
        await shop.populate({ path: "items" })
        const enrichedShop = await attachRatingsToShopItems(shop);
        return res.status(200).json(enrichedShop);

    } catch (error) {
        return res.status(500).json({ messege: `error found ${error}` })
    }
}

export const getItemByCity = async (req, res) => {
    try {
        const { city } = req.params

        const qCity = String(city || '').trim();

        // Use a case-insensitive partial match to handle variations like extra words
        const regex = new RegExp(qCity, 'i');

        const shops = await Shop.find({
            city: { $regex: regex }
        }).populate('items')

        
        const shopId = shops.map((shop) => shop._id);
        
        const items = await Item.find({shop : {$in : shopId}})
        const enrichedItems = await attachRatingsToItems(items);

         return res.status(200).json(enrichedItems);

    } catch (error) {
        return res.status(500).json({ messege: `error found ${error}` })
    }
}

// Helper to attach ratings to items dynamically based on delivered orders containing them
export const attachRatingsToItems = async (items) => {
    if (!items) return items;

    const isArray = Array.isArray(items);
    const itemsList = isArray ? items : [items];

    const enrichedItems = await Promise.all(itemsList.map(async (itemDoc) => {
        if (!itemDoc) return itemDoc;
        const itemObj = itemDoc.toObject ? itemDoc.toObject() : itemDoc;

        const orders = await Order.find({
            "items.item": itemObj._id,
            status: "Delivered",
            rating: { $exists: true, $ne: null }
        });

        if (orders.length > 0) {
            const sum = orders.reduce((acc, order) => acc + (order.rating || 0), 0);
            itemObj.averageRating = parseFloat((sum / orders.length).toFixed(1));
            itemObj.ratingCount = orders.length;
        } else {
            itemObj.averageRating = 0;
            itemObj.ratingCount = 0;
        }

        return itemObj;
    }));

    return isArray ? enrichedItems : enrichedItems[0];
};

export const attachRatingsToShopItems = async (shopDoc) => {
    if (!shopDoc) return shopDoc;
    const shopObj = shopDoc.toObject ? shopDoc.toObject() : shopDoc;
    if (shopObj.items && shopObj.items.length > 0) {
        shopObj.items = await attachRatingsToItems(shopObj.items);
    }
    return shopObj;
};

export const attachRatingsToMultipleShops = async (shops) => {
    if (!shops) return shops;
    return await Promise.all(shops.map(async (shop) => {
        return await attachRatingsToShopItems(shop);
    }));
};