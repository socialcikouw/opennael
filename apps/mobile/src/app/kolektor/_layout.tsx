import { Stack } from "expo-router";
import { TiraiMode } from "@/fitur/mode";
import { OPSI_STACK } from "@/tema";

/**
 * Layar-layar kolektor (penjaga peran di `app/_layout.tsx`): tiga grup mode — `(kerja)`,
 * `(rekap)`, `(akun)`, masing-masing navigator tab sendiri — dan layar bertumpuk di atasnya.
 * `TiraiMode` di atas semuanya: layar transisi saat beralih mode.
 */
export default function TataLetakKolektor() {
  return (
    <>
      <Stack screenOptions={OPSI_STACK}>
        <Stack.Screen name="(kerja)" options={{ headerShown: false }} />
        <Stack.Screen name="(rekap)" options={{ headerShown: false }} />
        <Stack.Screen name="(akun)" options={{ headerShown: false }} />
        <Stack.Screen name="notifikasi" options={{ title: "Notifikasi" }} />
        <Stack.Screen name="ringkasan" options={{ title: "Ringkasan" }} />
        <Stack.Screen name="mutasi-kas" options={{ title: "Mutasi Kas" }} />
        <Stack.Screen name="gaji" options={{ title: "Gaji" }} />
        <Stack.Screen name="absensi" options={{ title: "Absensi" }} />
        <Stack.Screen name="buku/index" options={{ title: "Buku" }} />
        <Stack.Screen name="buku/[id]" options={{ title: "Buku Nasabah" }} />
        <Stack.Screen name="riwayat-kas/index" options={{ title: "Riwayat Kas" }} />
        <Stack.Screen name="riwayat-kas/[tanggal]" options={{ title: "Kas Harian" }} />
        <Stack.Screen name="storting" options={{ title: "Storting Hari Ini" }} />
        <Stack.Screen name="droping" options={{ title: "Droping Hari Ini" }} />
        <Stack.Screen name="nasabah/[id]" options={{ title: "Nasabah" }} />
        <Stack.Screen name="pinjaman/[id]" options={{ title: "Pinjaman" }} />
        <Stack.Screen name="gulung/[id]" options={{ title: "Gulung" }} />
        <Stack.Screen name="bayar/[id]" options={{ title: "Bayar" }} />
        {/* Akad bertahap: layar biasa (bukan lembar/modal, 29 Nov 2026) dengan kepala & bilah
            kemajuan sendiri; usap-kembali dimatikan supaya isian tak hilang tak sengaja (✕ dan
            tombol kembali Android menanyakan dulu). */}
        <Stack.Screen
          name="akad"
          options={{ title: "Akad", headerShown: false, gestureEnabled: false }}
        />
      </Stack>
      <TiraiMode />
    </>
  );
}
