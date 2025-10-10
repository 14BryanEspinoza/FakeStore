// Import For React
import { useState } from "react";
// Import Component
import { Button, CustomLink, Profile } from "../components";
// Import React Icons
import { IoSearchOutline } from "react-icons/io5";
import { LuShoppingCart } from "react-icons/lu";
// Import Assets
import Logo from "../assets/logo.ico";

// Layout Navbar
export const Navbar = () => {
  // State
  const [openModal, setOpenModal] = useState(false);

  // Handle Event Modal
  const handleModal = () => {
    setOpenModal(!openModal)
  }

  return (
    <div className="fixed w-full z-20">
      {/* Navbar */}
      <nav className="flex items-center justify-between top-0 z-10 w-4/5 mx-auto py-4 px-8 rounded-b-xl shadow-lg bg-white">
        {/* Logo */}
        <div className="flex items-center gap-4 size-8">
          <img src={Logo} alt="Logo de la App"
          />
          <span className="font-bold">
            FakeStore
          </span>
        </div>
        {/* Links */}
        <ul className="flex items-center gap-4">
          <CustomLink ruta="home">
            Home
          </CustomLink>
          <CustomLink ruta="products">
            Products
          </CustomLink>
          <CustomLink ruta="contact">
            Contact
          </CustomLink>
        </ul>
        {/* Functions */}
        <div className="flex items-center gap-4">
          <CustomLink ruta="search" className="p-2 border rounded-3xl border-gray-300" >
            <IoSearchOutline />
          </ CustomLink>
          <CustomLink ruta="shopping" className="p-2 border rounded-3xl border-gray-300" >
            <LuShoppingCart />
          </ CustomLink>
          <Button onClick={handleModal}>
            <img
              src="https://avatars.githubusercontent.com/u/176938854?v=4"
              alt="imagen profile"
              className="size-8 rounded-full"
            />
          </ Button>
        </div>
        {/* Modal Profile */}
        {openModal ? <Profile clickModal={handleModal} /> : " "}
      </nav >
    </div>
  )
}