// Import For React
import { useState } from 'react';
// Import Component
import { Button, CustomLink, Profile } from '../components';
// Import React Icons
import { IoSearchOutline } from 'react-icons/io5';
import { LuShoppingCart } from 'react-icons/lu';
// Import Assets
import Logo from '../assets/logo.ico';

// Layout Navbar
export const Navbar = () => {
  // State
  const [openModal, setOpenModal] = useState(false);

  // Handle Event Modal
  const handleModal = () => {
    setOpenModal(!openModal);
  };

  return (
    <div className='fixed z-20 w-full'>
      {/* Navbar */}
      <nav className='top-0 z-10 mx-auto flex w-4/5 items-center justify-between rounded-b-xl bg-white px-8 py-4 shadow-lg'>
        {/* Logo */}
        <div className='flex size-8 items-center gap-4'>
          <img src={Logo} alt='Logo de la App' />
          <span className='font-bold'>FakeStore</span>
        </div>
        {/* Links */}
        <ul className='flex items-center gap-4'>
          <CustomLink ruta='home'>Home</CustomLink>
          <CustomLink ruta='products'>Products</CustomLink>
          <CustomLink ruta='contact'>Contact</CustomLink>
        </ul>
        {/* Functions */}
        <div className='flex items-center gap-4'>
          <a href='#search' className='rounded-3xl border border-gray-300 p-2'>
            <IoSearchOutline />
          </a>
          <a href='#shopping' className='rounded-3xl border border-gray-300 p-2'>
            <LuShoppingCart />
          </a>
          <Button onClick={handleModal}>
            <img
              src='https://avatars.githubusercontent.com/u/176938854?v=4'
              alt='imagen profile'
              className='size-8 rounded-full'
            />
          </Button>
        </div>
        {/* Modal Profile */}
        {openModal ? <Profile clickModal={handleModal} /> : ' '}
      </nav>
    </div>
  );
};
