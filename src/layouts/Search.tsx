// Import For Components
import { Button } from '../components';

export const Search = () => {
  return (
    <div
      id='search'
      className='relative bottom-12 z-10 mx-auto flex w-4/5 items-center justify-between rounded-t-xl bg-white px-8 py-4'
    >
      {/* Title */}
      <h2 className='text-lg font-bold'>Give All You Need</h2>
      {/* Search */}
      <div>
        <input
          type='text'
          placeholder='Search of products'
          className='rounded-s-3xl border border-gray-300 px-4 py-1 outline-none'
        />
        <Button
          children='Search'
          onClick={() => {}}
          className='rounded-e-3xl border border-gray-300 bg-[#538FC3] px-4 py-1'
          hover
        />
      </div>
    </div>
  );
};
