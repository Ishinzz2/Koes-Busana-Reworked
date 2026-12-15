"use client";

import { Tombol } from "./tombol";

export const TombolCetak = () => (
  <Tombol varian="garis" onClick={() => window.print()}>
    Cetak atau simpan PDF
  </Tombol>
);
