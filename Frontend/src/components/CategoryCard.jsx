import React from 'react'

const CategoryCard = ({ data, isSelected, onClick }) => {
  return (
    <div 
      onClick={onClick}
      className={`w-36 h-36 rounded-2xl bg-white border cursor-pointer shrink-0 overflow-hidden shadow-md shadow-orange-950/2 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-305 relative ${
        isSelected 
          ? 'border-[#ff4d2d] ring-4 ring-[#ff4d2d]/10 scale-102 z-10' 
          : 'border-gray-100 hover:border-gray-300'
      }`}
    >
      <img 
        src={data.image} 
        alt={data.category} 
        className="w-full h-full object-cover hover:scale-105 transform transition-transform duration-300" 
      />

      <div className="absolute bottom-0 left-0 w-full px-2 py-2.5 text-center bg-gradient-to-t from-black/80 via-black/45 to-transparent">
        <p className="text-xs font-bold text-white tracking-wide uppercase">
          {data.category}
        </p>
      </div>
    </div>
  )
}

export default CategoryCard
