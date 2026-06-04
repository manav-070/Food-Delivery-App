import React from 'react'
import { useSelector } from 'react-redux'
import UserDashboard from '../components/UserDashboard'
import OwnerDashboard from '../components/OwnerDashboard'
import DeliveryBoyDashboard from '../components/DeliveryBoyDashboard'

function Home() {
    const userData = useSelector((state) => state.user?.userData)
    const role = userData?.role?.toLowerCase()

  return (
    <div className='w-full min-h-screen flex flex-col items-center bg-[#fff9f6]'>

      {role === 'user' && <UserDashboard />}
      {role === 'owner' && <OwnerDashboard />}
      {role === 'deliveryboy' && <DeliveryBoyDashboard />}

    </div>
  )
}

export default Home
