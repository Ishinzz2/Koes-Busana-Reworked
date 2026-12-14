export default function MemuatKatalog() {
  return (
    <div className="wadah py-6 md:py-12" role="status">
      <span className="sr-only">Memuat produk</span>
      <div aria-hidden className="animate-pulse">
        <div className="h-10 w-72 max-w-full rounded-tombol bg-linen" />
        <div className="mt-4 h-5 w-96 max-w-full rounded-tombol bg-linen" />
        <div className="mt-8 h-12 w-full rounded-tombol bg-linen" />
        <div className="mt-12 grid grid-cols-2 gap-x-2.5 gap-y-6 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i}>
              <div className="aspect-4/5 rounded-kartu bg-linen" />
              <div className="mt-3 h-5 w-3/4 rounded-badge bg-linen" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
