import "server-only";
import { sanityServerClient } from "@/sanity/lib/server";
import {
  buatTokenMentah,
  hashToken,
  kedaluwarsaPada,
  tokenMasihSah,
  type JenisToken,
} from "@/lib/token";

/**
 * Penerbitan & pemakaian token sekali pakai (reset sandi / verifikasi email).
 *
 * Aturan:
 *  - token mentah hanya dikirim ke pengguna, database hanya menyimpan hash
 *  - menerbitkan token baru otomatis membatalkan token lama yang belum dipakai
 *    untuk jenis yang sama (mencegah banyak tautan hidup sekaligus)
 *  - token yang sudah dipakai tidak bisa dipakai ulang (usedAt)
 */
export async function terbitkanToken(
  userId: string,
  jenis: JenisToken
): Promise<string> {
  const lama = await sanityServerClient.fetch<string[]>(
    `*[_type == "authToken" && jenis == $jenis && usedAt == null
       && user._ref == $uid]._id`,
    { jenis, uid: userId }
  );

  const sekarang = new Date().toISOString();
  if (lama.length > 0) {
    const tx = sanityServerClient.transaction();
    for (const id of lama) tx.patch(id, (p) => p.set({ usedAt: sekarang }));
    await tx.commit();
  }

  const mentah = buatTokenMentah();
  await sanityServerClient.create({
    _type: "authToken",
    user: { _type: "reference", _ref: userId },
    jenis,
    tokenHash: hashToken(mentah),
    expiresAt: kedaluwarsaPada(jenis),
    createdAt: sekarang,
  });
  return mentah;
}

export type TokenTersimpan = {
  _id: string;
  _rev: string;
  userId: string;
  expiresAt?: string | null;
  usedAt?: string | null;
};

export async function cariTokenSah(
  tokenMentah: string,
  jenis: JenisToken
): Promise<TokenTersimpan | null> {
  if (!tokenMentah || tokenMentah.length < 16 || tokenMentah.length > 200) {
    return null;
  }
  const dok = await sanityServerClient.fetch<TokenTersimpan | null>(
    `*[_type == "authToken" && jenis == $jenis && tokenHash == $hash][0]{
      _id, _rev, expiresAt, usedAt, "userId": user._ref
    }`,
    { jenis, hash: hashToken(tokenMentah) }
  );
  if (!dok || !dok.userId) return null;
  return tokenMasihSah(dok) ? dok : null;
}

/** False bila token baru saja dipakai permintaan lain. */
export async function tandaiTokenDipakai(token: Pick<TokenTersimpan, "_id" | "_rev">): Promise<boolean> {
  return sanityServerClient
    .patch(token._id)
    .ifRevisionId(token._rev)
    .set({ usedAt: new Date().toISOString() })
    .commit()
    .then(() => true, () => false);
}
