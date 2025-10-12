// Import For Components
import { Button } from "../components"

export const Search = () => {
  return (
    <div id="search" className="relative flex items-center justify-between bottom-12 z-10 w-4/5 mx-auto py-4 px-8 rounded-t-xl bg-white">
      {/* Title */}
      <h2 className="font-bold text-lg">Give All You Need</h2>
      {/* Search */}
      <div>
        <input
          type="text"
          placeholder="Search of products"
          className="px-4 py-1 rounded-s-3xl border outline-none border-gray-300"
        />
        <Button
          children="Search"
          onClick={() => { }}
          className="px-4 py-1 rounded-e-3xl border border-gray-300 bg-[#538FC3]"
          hover
        />
      </div>
    </div>
  )
}