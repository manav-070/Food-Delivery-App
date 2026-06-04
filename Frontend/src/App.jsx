import React from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Signin from './pages/Signin'
import Signup from './pages/Signup'
import ForgetPass from './pages/ForgetPass'
import useGetCurrentUser from './hookes/useGetCurrentUser'
import { useSelector } from 'react-redux'
import Home from './pages/Home'
import useGetCity from './hookes/useGetCity'
import useGetShop from './hookes/useGetShop'
import CreateEditShop from './pages/CreateEditShop'
import CreateItem from './pages/CreateItem'
import EditItem from './pages/EditItem'
import CheckOut from './pages/CheckOut'
import useGetShopByCity from './hookes/useGetShopByCity'
import useItemByCity from './hookes/useItemByCity'
import MyOrder from './components/MyOrder'
import OwnerOrders from './components/OwnerOrders'
export const serverUrl = "http://localhost:8000"


function App() {
  useGetCurrentUser()
  useGetCity()
  useGetShop()
  useGetShopByCity();
  useItemByCity();

  const {userData} = useSelector(state => state.user) 

  return (
   <Routes>
      <Route path='/signin' element={!userData ? <Signin /> : <Navigate to={"/"}/>}/>
      <Route path='/signup' element={!userData ?<Signup /> : <Navigate to={"/"}/>}/>
      <Route path='/forgetpass' element={!userData ?<ForgetPass />: <Navigate to={"/"}/>}></Route>
      <Route path='/' element={userData ? <Home/> : <Navigate to={"/signin"}/>}></Route>
      <Route path='/add-item' element={userData ? <CreateItem/> : <Navigate to={"/signin"}/>}></Route>
      <Route path='/create-edit'  element={userData ? <CreateEditShop/> : <Navigate to={"/signin"}/>}></Route>
      <Route path='/edit-item/:itemId' element={userData ? <EditItem/> : <Navigate to="/signin"/>}></Route>
      <Route path='/pending-order' element={userData ? (userData.role?.toLowerCase() === 'owner' ? <OwnerOrders /> : <MyOrder />) : <Navigate to="/signin"/>}></Route>
      <Route path='/checkout' element={userData ? <CheckOut /> : <Navigate to="/signin"/>}></Route>
   </Routes>
  )
}

export default App
