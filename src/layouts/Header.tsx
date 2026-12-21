// Layout Header
export const Header = () => {
  return (
    <div className='relative z-10'>
      <img
        src='https://i.pinimg.com/1200x/37/29/d2/3729d2f8fd9293c688c85ea8599921eb.jpg'
        alt='one piece background'
        className='h-dvh w-full object-cover object-bottom'
      />
      <p className='absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transform text-9xl font-bold text-white shadow-black text-shadow-lg'>
        FakeStore
      </p>
    </div>
  );
};
