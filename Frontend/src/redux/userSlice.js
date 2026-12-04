import { createSlice } from "@reduxjs/toolkit";

const userSlice = createSlice({
    name: "user",
    initialState: {
        userData: null,
        city: null,
        locationStatus: 'idle',
        locationRetryCount: 0,
        shopInMyCity: null,
        itemInMyCity: null,
        cartItems : []
    },
    reducers: {
        setUserData: (state, action) => {
            state.userData = action.payload
        },
        setCity: (state, action) => {
            state.city = action.payload
        },
        setLocationStatus: (state, action) => {
            state.locationStatus = action.payload
        },
        retryLocationLookup: (state) => {
            state.locationRetryCount += 1
        },
        setShopInMyCity: (state, action) => {
            state.shopInMyCity = action.payload
        },
        setItemInMyCity: (state, action) => {
            state.itemInMyCity= action.payload
        },
        addItem : (state,action) => {
            const cartitem = action.payload;
            const existing = state.cartItems.find(i => i.id == cartitem.id)

            if(existing){
                existing.quantity = Math.min(5, existing.quantity + cartitem.quantity)
            }else{
                cartitem.quantity = Math.min(5, cartitem.quantity);
                state.cartItems.push(cartitem)
            }

            console.log(state.cartItems);
        },
        increaseQuantity: (state, action) => {
            const itemId = action.payload;
            const existing = state.cartItems.find(i => i.id == itemId)
            if (existing) {
                existing.quantity = Math.min(5, existing.quantity + 1)
            }
        },
        decreaseQuantity: (state, action) => {
            const itemId = action.payload;
            const existing = state.cartItems.find(i => i.id == itemId)
            if (existing) {
                if (existing.quantity > 1) {
                    existing.quantity -= 1
                } else {
                    state.cartItems = state.cartItems.filter(i => i.id != itemId)
                }
            }
        },
        updateCartQuantity: (state, action) => {
            const { id, quantity } = action.payload;
            const existing = state.cartItems.find(i => i.id == id)
            if (existing) {
                existing.quantity = Math.min(5, quantity)
            }
        },
        removeItem: (state, action) => {
            const itemId = action.payload;
            state.cartItems = state.cartItems.filter(i => i.id != itemId)
        },
        clearCart: (state) => {
            state.cartItems = [];
        }
    }
})

export const { setUserData, setCity, setLocationStatus, retryLocationLookup, setShopInMyCity, setItemInMyCity, addItem, increaseQuantity, decreaseQuantity, updateCartQuantity, removeItem, clearCart } = userSlice.actions

export default userSlice.reducer;