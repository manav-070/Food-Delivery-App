import React from 'react'
import Nav from './Nav'
import { useSelector } from 'react-redux'
import { FaUtensils } from "react-icons/fa6";
import { useNavigate } from "react-router-dom";
import { MdEdit } from "react-icons/md";
import OwnerItemCard from './OwnerItemCard';

function OwnerDashboard() {
  const { shopData } = useSelector(state => state.owner)

  const navigate = useNavigate();

  const handleCreateShop = () => {
    navigate('/create-edit')
  }

  const handleCreateItem = () => {
    navigate('/add-item')
  }
  return (
    <div className="w-full min-h-screen flex flex-col items-center bg-[#fff9f6]">
      <Nav />

      {
        !shopData &&
        <div className="mx-auto flex min-h-[80vh] w-full max-w-6xl items-center justify-center px-4 pt-24 pb-12 sm:px-6">
          <div className="w-full max-w-md rounded-2xl border border-orange-100 bg-white p-8 text-center shadow-xl shadow-orange-950/5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#ffede8] text-[#ff4d2d] shadow-sm mb-6">
              <FaUtensils className="text-3xl" />
            </div>
            <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">Create Your Shop</h2>
            <p className="mt-3 text-sm text-gray-500 leading-relaxed">
              Add your shop details to list delicious food items and start receiving orders from customers.
            </p>
            <button
              type="button"
              onClick={handleCreateShop}
              className="mt-8 w-full py-3 px-4 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] text-white font-bold rounded-xl shadow-[0_4px_12px_rgba(255,77,45,0.2)] hover:shadow-[0_6px_20px_rgba(255,77,45,0.3)] hover:from-[#e03f20] hover:to-[#ff633b] active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              Add Shop Details
            </button>
          </div>
        </div>
      }

      {
        shopData &&
        <div className="w-full flex flex-col items-center gap-6 px-4 sm:px-6 mt-20">
          <div className="bg-white shadow-xl shadow-orange-950/2 mt-8 rounded-2xl overflow-hidden border border-orange-50/50 hover:shadow-2xl transition-all duration-300 w-full max-w-3xl relative">
            
            <button 
              type="button"
              className="w-9 h-9 cursor-pointer bg-white hover:bg-orange-50 text-[#ff4d2d] border border-orange-100 rounded-xl shadow-md flex items-center justify-center absolute right-4 top-4 z-10 hover:scale-105 active:scale-95 transition-all duration-200" 
              onClick={handleCreateShop}
              title="Edit Shop Details"
            >
              <MdEdit size={16} />
            </button>

            <img
              src={shopData.image}
              alt={shopData.name}
              className="w-full h-48 sm:h-72 object-cover"
            />

            <div className="p-6 sm:p-8">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight mb-2">
                {shopData.name}
              </h1>
              <div className="flex flex-col gap-1 text-sm text-gray-500 font-medium">
                <p className="flex items-center gap-1.5">
                  <span>📍</span> {shopData.address}
                </p>
                <p className="flex items-center gap-1.5 mt-0.5">
                  <span>🏢</span> {shopData.city}, {shopData.state}
                </p>
              </div>
            </div>
          </div>
        </div>
      }

      {
        shopData && shopData.items?.length === 0 &&
        <div className="mx-auto flex w-full max-w-6xl items-center justify-center px-4 pt-8 pb-16 sm:px-6">
          <div className="w-full max-w-md rounded-2xl border border-orange-100 bg-white p-8 text-center shadow-xl shadow-orange-950/5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#ffede8] text-[#ff4d2d] shadow-sm mb-6">
              <FaUtensils className="text-3xl" />
            </div>
            <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">List Food Items</h2>
            <p className="mt-3 text-sm text-gray-500 leading-relaxed">
              Start adding delicious food items to your menu so customers can start placing orders.
            </p>
            <button
              type="button"
              onClick={handleCreateItem}
              className="mt-8 w-full py-3 px-4 bg-gradient-to-r from-[#ff4d2d] to-[#ff7a55] text-white font-bold rounded-xl shadow-[0_4px_12px_rgba(255,77,45,0.2)] hover:shadow-[0_6px_20px_rgba(255,77,45,0.3)] hover:from-[#e03f20] hover:to-[#ff633b] active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              List First Item
            </button>
          </div>
        </div>
      }

      {shopData?.items?.length > 0 &&
        <div className="flex flex-col items-center gap-5 w-full max-w-3xl px-4 pt-10 pb-24">
          <div className="w-full flex justify-between items-center mb-2">
            <h3 className="text-xl font-extrabold text-gray-900 tracking-tight">Listed Menu Items ({shopData.items.length})</h3>
            <button 
              onClick={handleCreateItem}
              className="text-xs font-bold text-[#ff4d2d] bg-orange-50 border border-orange-100/50 px-4 py-2 rounded-xl hover:bg-[#ffede8] transition-colors cursor-pointer"
            >
              + Add Item
            </button>
          </div>
          {shopData.items.map((item, index) => (
            <OwnerItemCard data={item} key={index}/>
          ))}
        </div>
      }

    </div>
  )
}

export default OwnerDashboard
