// Layout Header
export const Header = () => {
  return (
    <div className="relative z-10">
      <img
        src="https://i.pinimg.com/1200x/37/29/d2/3729d2f8fd9293c688c85ea8599921eb.jpg"
        alt="one piece background"
        className="w-full h-dvh object-cover object-bottom"
      />
      <p className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 font-bold text-9xl text-white text-shadow-lg shadow-black">FakeStore</p>
    </div>
  )
}