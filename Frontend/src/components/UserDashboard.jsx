import React, { useEffect, useRef, useState } from 'react'
import Nav from './Nav'
import CategoryCard from './CategoryCard'
import { categories } from '../category'
import { FaArrowCircleLeft, FaArrowCircleRight } from "react-icons/fa";
import { useDispatch, useSelector } from 'react-redux';
import FoodCad from './FoodCad';
import { retryLocationLookup, setCity, setLocationStatus } from '../redux/userSlice';

function UserDashboard() {
  const dispatch = useDispatch()
  const { city, locationStatus, shopInMyCity, itemInMyCity } = useSelector(state => state.user)
  const categoriesRowRef = useRef(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedShop, setSelectedShop] = useState(null)
  const [manualCity, setManualCity] = useState('')

  const foodItems = Array.isArray(itemInMyCity) ? itemInMyCity : []

  // Filter by category and selected shop, NOT by search query
  const filteredFoodItems = foodItems.filter(item => {
    const itemShopId = item.shop?._id || item.shop
    const matchesCategory = selectedCategory === "All" || (item.category || '').toLowerCase() === selectedCategory.toLowerCase()
    const matchesShop = !selectedShop || itemShopId === selectedShop
    return matchesCategory && matchesShop
  })

  const handleSuggestionSelect = (item) => {
    setSelectedCategory("All"); // Reset category filter so the item is visible
    setSelectedShop(null); // Reset shop filter so the item is visible
    setSearchQuery(""); // Clear the search text to close dropdown

    // We need to wait for state updates to render the item before scrolling
    setTimeout(() => {
      const element = document.getElementById(`food-item-${item._id}`)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' })
        element.classList.add('ring-4', 'ring-[#ff4d2d]', 'scale-105', 'z-10')
        setTimeout(() => {
          element.classList.remove('ring-4', 'ring-[#ff4d2d]', 'scale-105', 'z-10')
        }, 2000)
      }
    }, 100);
  }

  useEffect(() => {
    const categoriesRow = categoriesRowRef.current
    if (!categoriesRow) return

    const updateArrowVisibility = () => {
      const { scrollLeft, scrollWidth, clientWidth } = categoriesRow
      const maxScrollLeft = scrollWidth - clientWidth

      setCanScrollLeft(scrollLeft > 2)
      setCanScrollRight(scrollLeft < maxScrollLeft - 2)
    }

    updateArrowVisibility()
    categoriesRow.addEventListener('scroll', updateArrowVisibility)
    window.addEventListener('resize', updateArrowVisibility)

    return () => {
      categoriesRow.removeEventListener('scroll', updateArrowVisibility)
      window.removeEventListener('resize', updateArrowVisibility)
    }
  }, [])

  const handleCategoryScroll = (direction) => {
    if (!categoriesRowRef.current) return

    categoriesRowRef.current.scrollBy({
      left: direction === 'left' ? -300 : 300,
      behavior: 'smooth'
    })
  }

  const handleManualCitySubmit = (event) => {
    event.preventDefault()
    const selectedCity = manualCity.trim()
    if (!selectedCity) return

    dispatch(setCity(selectedCity))
    dispatch(setLocationStatus('manual'))
  }

  return (
    <div className="w-full min-h-screen flex flex-col items-center bg-[#fff9f6]">
      <Nav searchQuery={searchQuery} setSearchQuery={setSearchQuery} onSuggestionSelect={handleSuggestionSelect} />

      <div className="w-full max-w-6xl flex flex-col gap-6 items-start px-4 pt-28">
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">Inspiration for your first order</h1>

        <div className="w-full relative">
          {canScrollLeft && (
            <button
              type="button"
              className="absolute left-2 top-1/2 -translate-y-1/2 z-10 rounded-xl bg-white/95 p-2 shadow-md border border-orange-100 hover:bg-orange-50 hover:border-[#ff4d2d]/30 transition-all cursor-pointer flex items-center justify-center"
              onClick={() => handleCategoryScroll('left')}
              aria-label="Scroll categories left"
            >
              <FaArrowCircleLeft size={20} className="text-[#ff4d2d]" />
            </button>
          )}

          <div ref={categoriesRowRef} className="w-full flex overflow-x-auto gap-4 pt-2 pb-4 hide-scrollbar">
            {categories.map((cate, index) => (
              <CategoryCard
                data={cate}
                key={index}
                isSelected={selectedCategory === cate.category}
                onClick={() => setSelectedCategory(cate.category)}
              />
            ))}
          </div>

          {canScrollRight && (
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 z-10 rounded-xl bg-white/95 p-2 shadow-md border border-orange-100 hover:bg-orange-50 hover:border-[#ff4d2d]/30 transition-all cursor-pointer flex items-center justify-center"
              onClick={() => handleCategoryScroll('right')}
              aria-label="Scroll categories right"
            >
              <FaArrowCircleRight size={20} className="text-[#ff4d2d]" />
            </button>
          )}
        </div>
      </div>

      <div className="w-full max-w-6xl flex flex-col gap-6 items-start px-4 pt-12">
        <div className="flex justify-between items-end w-full">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
              {city
                ? `Best Shops in ${city}`
                : locationStatus === 'error'
                  ? 'Location unavailable'
                  : 'Finding shops near you...'}
            </h1>
            <p className="text-sm text-gray-500 mt-1">Order from the finest rated restaurants in your area</p>
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="text-[10px] text-gray-400 hover:underline"
            >
              Location data © OpenStreetMap contributors
            </a>
          </div>
          {selectedShop && (
            <button
              onClick={() => setSelectedShop(null)}
              className="text-xs font-bold text-[#ff4d2d] bg-orange-50 border border-orange-100/50 px-4 py-2 rounded-xl hover:bg-[#ffede8] transition-colors cursor-pointer"
            >
              Clear Filter
            </button>
          )}
        </div>

        <div className="w-full mt-4">
          {shopInMyCity && shopInMyCity.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {shopInMyCity.map((shop) => (
                <div
                  key={shop._id}
                  onClick={() => setSelectedShop(selectedShop === shop._id ? null : shop._id)}
                  className={`p-4 bg-white rounded-2xl cursor-pointer transition-all duration-300 border ${selectedShop === shop._id
                      ? 'border-[#ff4d2d] shadow-lg shadow-orange-950/5 scale-[1.01]'
                      : 'border-gray-150 hover:border-gray-300 hover:shadow-md hover:-translate-y-0.5'
                    }`}
                >
                  <div className="w-full h-44 bg-gray-100 rounded-xl overflow-hidden shadow-inner">
                    <img
                      src={shop.image?.secure_url || shop.image || '/placeholder.png'}
                      alt={shop.name}
                      className="w-full h-full object-cover hover:scale-103 transform transition-transform duration-300"
                      onError={(e) => e.target.src = '/placeholder.png'}
                    />
                  </div>
                  <h3 className="mt-4 font-extrabold text-lg text-gray-800 leading-snug">{shop.name}</h3>
                  <p className="text-xs font-semibold text-gray-500 mt-1">{shop.address || shop.city}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="w-full p-8 bg-gray-50 border border-gray-100 rounded-2xl text-center">
              <div className="text-gray-500 font-medium">
                {city
                  ? <p>{`No shops found in ${city}.`}</p>
                  : locationStatus === 'error'
                    ? (
                      <>
                        <p>Could not determine your city automatically. Choose a city or retry location access.</p>
                        <form className="mt-4 flex flex-wrap justify-center gap-2" onSubmit={handleManualCitySubmit}>
                          <label className="sr-only" htmlFor="manual-city">City</label>
                          <input
                            id="manual-city"
                            type="text"
                            value={manualCity}
                            onChange={event => setManualCity(event.target.value)}
                            maxLength={80}
                            required
                            placeholder="Enter your city"
                            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                          />
                          <button
                            type="submit"
                            className="rounded-lg bg-[#ff4d2d] px-4 py-2 text-sm font-bold text-white"
                          >
                            Use city
                          </button>
                          <button
                            type="button"
                            onClick={() => dispatch(retryLocationLookup())}
                            className="rounded-lg border border-orange-200 bg-white px-4 py-2 text-sm font-bold text-[#ff4d2d]"
                          >
                            Retry location
                          </button>
                        </form>
                      </>
                    )
                    : <p>Finding your city to show nearby shops...</p>}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="w-full max-w-6xl flex flex-col gap-6 items-start px-4 pt-12 pb-24">
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900">
          {selectedShop
            ? `Food Items from "${shopInMyCity.find(s => s._id === selectedShop)?.name}"`
            : (selectedCategory === "All" ? "Suggested Food Items" : `${selectedCategory} Items`)}
        </h1>

        {filteredFoodItems.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 w-full justify-items-center">
            {filteredFoodItems.map((item) => (
              <div key={item._id} id={`food-item-${item._id}`} className="transition-all duration-500 w-full flex justify-center">
                <FoodCad data={item} />
              </div>
            ))}
          </div>
        ) : (
          <div className="w-full p-12 bg-white border border-gray-100 rounded-2xl text-center shadow-sm">
            <p className="text-gray-500 font-semibold">
              {selectedShop
                ? `No ${selectedCategory !== 'All' ? selectedCategory : 'food'} items available from this shop right now.`
                : `No ${selectedCategory} items available in ${city || 'your area'}.`}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default UserDashboard
