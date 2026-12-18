"use client";
import { useEffect, useState } from "react";

/** "Hello" in 60 languages, flicking past in the corner. Starts with Namaste. */
export const HELLOS = [
  "नमस्ते", "Hello", "Ciao", "Bonjour", "Hola", "Hallo", "Olá", "Привет", "こんにちは", "안녕하세요",
  "你好", "مرحبا", "שלום", "Merhaba", "Γεια σου", "Hej", "Hei", "Ahoj", "Cześć", "Szia",
  "Salut", "Sawubona", "Jambo", "Sannu", "Kamusta", "Xin chào", "สวัสดี", "Selamat pagi", "Halo", "வணக்கம்",
  "নমস্কার", "ਸਤ ਸ੍ਰੀ ਅਕਾਲ", "કેમ છો", "ನಮಸ್ಕಾರ", "നമസ്കാരം", "నమస్కారం", "नमस्कार", "ଜୟ ଜଗନ୍ନାଥ", "Aloha", "Kia ora",
  "سلام", "Salve", "Dia dhuit", "Shwmae", "Tere", "Labas", "Sveiki", "Zdravo", "Bok", "Привіт",
  "Сайн байна уу", "བཀྲ་ཤིས་བདེ་ལེགས", "Kuzu zangpo", "Mingalaba", "Sua s'dei", "Sabaidee", "Moi", "Halló", "Bula", "Mbote",
];

export default function Hello() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((v) => (v + 1) % HELLOS.length), 230);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="hello" aria-label="Hello">
      <span key={i} className="hello-w">{HELLOS[i]}</span>
    </span>
  );
}
