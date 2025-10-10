// Import For React Dom
import { createPortal } from "react-dom"
// Import For Component
import { Button } from "./Button"
// Import For React Icons
import { FaX, FaPencil } from "react-icons/fa6"

// Interface Profile Props
interface ProfileProps {
  clickModal: () => void,
}

// Profile Component
export const Profile = ({ clickModal }: ProfileProps) => {

  return createPortal(
    // Container
    <div className="fixed inset-0 z-20">
      {/* BackDrop */}
      <div
        className="absolute inset-0 z-0 bg-black/80"
        onClick={clickModal}>
      </div>
      {/* Modal Container */}
      <div className="relative z-10 outline-none">
        {/* Close Button */}
        <Button
          className="absolute top-4 right-4 size-8 text-white"
          onClick={clickModal}
        >
          <FaX />
        </Button>
        {/* Content */}
        <div className="flex flex-col justify-center items-center w-1/2 mx-auto mt-4 pt-12 pb-4 rounded-2xl bg-white">
          {/* Img */}
          <div className="text-center">
            <img
              src="https://avatars.githubusercontent.com/u/176938854?v=4"
              alt="imagen profile"
              className="size-28 rounded-full"
            />
          </div>
          {/* Info */}
          <div className="w-full my-4 pb-4 text-center rounded-bl-4xl rounded-br-4xl border-b border-gray-300 shadow-2xl  ">
            <h2 className="mb-2 font-bold">Bryan Sanchez</h2>
            <p className="text-sm font-light">Carazo, Nic</p>
            <Button
              className="flex items-center gap-2 mt-4 py-1 px-3 mx-auto rounded-md bg-[#538FC3]"
              hover
              onClick={() => { }} >
              <FaPencil />
              Editar
            </ Button>
          </div>
          <div className="flex flex-col gap-2 py-12 text-gray-400">
            <p>Email: <span className="ml-20 text-gray-600">14BryanSaenz@gmail.com</span></p>
            <p>Cuidad: <span className="ml-18 text-gray-600">San Marcos</span></p>
            <p>Departamento: <span className="ml-4 text-gray-600">Carazo</span></p>
            <p>País: <span className="ml-23 text-gray-600">Nicaragua</span></p>
            <p>Tel: <span className="ml-25 text-gray-600">+505 1234 5678</span></p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}