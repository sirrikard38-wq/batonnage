import React, { useContext, useLayoutEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { useK } from '../textScale';
import { body } from '../theme';
import { PenCtx } from './pera';
import { penMark } from './pero';
import { Text, TextInput } from './Txt';
import { textWidth, useFontsTick } from './ui';

// Upis podatka o vinu (naziv, vinarija, sorta, podrijetlo) na crti. Dok se upisuje, na zaslonu se ništa ne pomiče gore-dolje,
// samo se crta glatko prilagodi (vlasnik, 30. 12.):
//  · tekst ima svoj okvir stalne širine (`max`), neovisan o crti, pa se zbog nje nikad ne prelomi;
//  · mjesto za drugi redak uvijek je tu: tekst stoji na crti, a predug naziv naraste prema gore, u to mjesto;
//  · crta je zaseban ukras ispod teksta: kreće od širine `from` i za svako se slovo produlji za širinu najšireg znaka.

const SIZE = 18;
/** Fontovi pera imaju niža mala slova: ovolika su 80 % onih od 18 px. */
const PEN_SIZE = 19.5;
const LINE = 24;
const PAD = 9;
/** Znakovi među kojima je najširi (u fontu i veličini polja). */
const WIDE = ['W', 'M', '@', '%', '&', 'Œ', 'Æ', '—', '…'];
const WEB = Platform.OS === 'web';
const GROW = WEB ? ({ transitionProperty: 'transform, background-color', transitionDuration: '0.26s', transitionTimingFunction: 'cubic-bezier(.25,.6,.3,1)' } as object) : null;

type Props = {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  /** natpis dok je prazno i ime za čitač zaslona */
  label: string;
  /** najveća širina crte i širina teksta (px) */
  max: number;
  /** širina crte dok u nju još stanu upisana slova (px) */
  from: number;
  color: string;
  muted: string;
  line: string;
  /** najviše znakova */
  maxLength?: number;
  autoFocus?: boolean;
  /** pisano perom (analiza): i natpis se pri ulasku ispiše */
  penned?: boolean;
};

export function LineField({ value, onChange, onSubmit, label, max, from, color, muted, line, maxLength = 60, autoFocus, penned }: Props) {
  const kk = useK();
  const fonts = useFontsTick();
  const pen = useContext(PenCtx);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  // otvoreno polje je spremno za upis; sljedeći podatak otvori se u istom polju, pa se piše dalje bez novog dodira
  // (tipkovnica ostane otvorena, a stranica zbog toga ne skoči)
  const at = useRef(autoFocus ? '' : label);
  useLayoutEffect(() => {
    if (!WEB || at.current === label) return;
    at.current = label;
    (input.current as unknown as HTMLElement | null)?.focus({ preventScroll: true });
  }, [label]);
  const one = Math.round(LINE * kk) + 2 * PAD;
  const two = Math.round(2 * LINE * kk) + 2 * PAD;
  const [need, setNeed] = useState(one);
  // koliko je visok upisani tekst (prije iscrtavanja, u istoj sličici u kojoj je slovo upisano)
  useLayoutEffect(() => {
    const el = input.current as unknown as HTMLTextAreaElement | null;
    if (!WEB || !el) return;
    const had = el.style.height;
    el.style.height = '0px';
    const h = el.scrollHeight;
    el.style.height = had;
    setNeed(h);
  }, [value, max, kk, fonts, pen]);
  const size = penned ? PEN_SIZE * pen.k : SIZE;
  const font = penned ? pen.row : body(600);
  const letter = Math.max(...WIDE.map((c) => textWidth(c, size, penned ? 400 : 600, fonts, 0, String(font.fontFamily), penned && pen.italic)));
  const width = Math.min(max, Math.max(from, 2 * PAD + Array.from(value).length * letter));
  return (
    <View style={{ width: max, height: two + 1, justifyContent: 'flex-end', paddingBottom: 1 }}>
      {/* (natpis praznog polja je tekst ispod njega, da se može ispisati; proziran je zajedno s tragom pera) */}
      {penned && !value ? (
        <View pointerEvents="none" aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: 1, paddingHorizontal: PAD, paddingVertical: PAD, opacity: 0.6 }}>
          <Text key={label} {...penMark('polje')} style={[font, { fontSize: size, lineHeight: LINE, color: muted, textAlign: 'center' }]}>{label}</Text>
        </View>
      ) : null}
      <TextInput
        ref={input}
        value={value}
        onChangeText={(v) => onChange(v.replace(/\n/g, ' '))}
        maxLength={maxLength}
        autoFocus={autoFocus && !WEB}
        multiline
        numberOfLines={1}
        blurOnSubmit
        // (na webu Enter potvrdi upis, a polje ostane odabrano – `blurOnSubmit` bi ga odmah napustio)
        onKeyPress={(e) => {
          const ev = e as unknown as React.KeyboardEvent;
          if (!WEB || ev.key !== 'Enter' || ev.shiftKey || ev.nativeEvent.isComposing || ev.keyCode === 229) return;
          ev.preventDefault();
          onSubmit();
        }}
        returnKeyType="done"
        placeholder={penned ? undefined : label}
        placeholderTextColor={muted + '99'}
        accessibilityLabel={label}
        onSubmitEditing={onSubmit}
        style={[font, { width: max, height: Math.min(two, Math.max(one, need)), borderWidth: 0, color, fontSize: size, lineHeight: LINE, textAlign: 'center', backgroundColor: 'transparent', paddingHorizontal: PAD, paddingVertical: PAD }, WEB ? ({ outlineStyle: 'none', resize: 'none', overflow: 'hidden' } as object) : null]}
      />
      <View pointerEvents="none" style={[{ position: 'absolute', left: 0, bottom: 0, width: max, height: 1, backgroundColor: line, transform: [{ scaleX: width / max }] }, GROW]} />
    </View>
  );
}
