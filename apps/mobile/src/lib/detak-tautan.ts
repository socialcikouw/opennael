import { useEffect, useRef } from "react";
import { Alert, AppState } from "react-native";
import { api, panggil } from "./api";
import type { Sesi } from "./sesi";

/** Jeda detak selama aplikasi terbuka (ms). */
export const JEDA_DETAK_MS = 10_000;

/**
 * DETAK TAUTAN (29 Nov 2026, keputusan pemilik: hanya bos yang melepas HP karyawan, berlaku
 * seketika). Selama ada sesi & aplikasi di depan, HP memanggil `GET /auth/detak` tiap 10 detik
 * dan setiap kali aplikasi kembali dibuka. Bila bos sudah memutus HP ini, server menjawab 401
 * → transport mencoba refresh → ditolak → sesi dihapus → penjaga rute membawa ke layar
 * tautkan. Tanpa detak pun semua aktivitas sudah ditolak server (penjaga perangkat); detak
 * membuat HP yang sedang diam ikut terlempar.
 *
 * Sesi yang hilang sendiri (bukan bos yang keluar dari HP-nya) diberi tahu sekali: karyawan
 * tak punya tombol keluar, jadi sesi lenyap = tautannya diputus (atau berakhir).
 */
export function useDetakTautan(s: Sesi | null | undefined) {
  const ada = s != null;
  const peranLalu = useRef<string | null>(null);

  // Pemberitahuan saat sesi lenyap.
  useEffect(() => {
    if (s) {
      peranLalu.current = s.pengguna.peran;
      return;
    }
    if (s === null && peranLalu.current && peranLalu.current !== "bos") {
      Alert.alert(
        "Tautan HP Terputus",
        "HP ini sudah tidak tertaut ke akun Anda. Minta bos menautkan HP ini lagi lewat kode QR.",
      );
    }
    if (s === null) peranLalu.current = null;
  }, [s]);

  useEffect(() => {
    if (!ada) return;
    let jalan = false;
    const detak = async () => {
      if (jalan || AppState.currentState !== "active") return;
      jalan = true;
      // Jaringan putus = diam saja (bukan tanda diputus); 401 diurus transport (sesi dihapus).
      await panggil(() => api.identitas.auth.detak.$get()).catch(() => null);
      jalan = false;
    };
    void detak();
    const pewaktu = setInterval(() => void detak(), JEDA_DETAK_MS);
    const langganan = AppState.addEventListener("change", (keadaan) => {
      if (keadaan === "active") void detak();
    });
    return () => {
      clearInterval(pewaktu);
      langganan.remove();
    };
  }, [ada]);
}
