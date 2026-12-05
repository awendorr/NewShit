import type { ComponentType } from 'react'
import type { DesignMeta, DesignProps } from './types'
import Birlesik from './Birlesik'
import Manset from './Manset'
import Radar from './Radar'
import Akis from './Akis'
import Bento from './Bento'
import Ozet from './Ozet'
import Cephe from './Cephe'
import Kanal from './Kanal'

export const DESIGNS: (DesignMeta & { Component: ComponentType<DesignProps> })[] = [
  { id: 'birlesik', name: 'NewShit (Akış + Bento + Kanal)', tagline: 'Seçilen birleşim: pano, kaydırmalı akış, kanallar ve cephe; 5 renk teması.', swatch: ['#09090B', '#FAFAFA', '#A0682D'], Component: Birlesik },
  { id: 'manset', name: 'Manşet', tagline: 'Gazete ruhu: serif manşetler, krem kâğıt, kırmızı mürekkep.', swatch: ['#F3EFE6', '#1C1917', '#B3261E'], Component: Manset },
  { id: 'radar', name: 'Radar', tagline: 'Terminal yoğunluğu: tek ekranda öncelik skoru, piyasa ve cephe.', swatch: ['#0E0F0C', '#E8E6DF', '#E0A526'], Component: Radar },
  { id: 'akis', name: 'Akış', tagline: 'Tam ekran dikey kartlar: kaydır, oku, geç.', swatch: ['#09090B', '#FAFAFA', '#34D399'], Component: Akis },
  { id: 'bento', name: 'Bento', tagline: 'Widget panosu: lig tablosu, piyasa, harita ve manşet aynı ızgarada.', swatch: ['#F4F4F2', '#18181B', '#E4572E'], Component: Bento },
  { id: 'ozet', name: 'Özet', tagline: 'Saat saat zaman çizelgesi: 5 dakikada günün brifingi.', swatch: ['#FAFAF7', '#111111', '#E8D547'], Component: Ozet },
  { id: 'cephe', name: 'Cephe', tagline: 'Harita önce: savaş takibi ana ekran, haberler alt panelde.', swatch: ['#11140F', '#D9DCCF', '#E2552D'], Component: Cephe },
  { id: 'kanal', name: 'Kanal', tagline: 'Mesajlaşma düzeni: her kategori bir kanal, haberler balon balon.', swatch: ['#EEECE7', '#1A1A1C', '#1F6FEB'], Component: Kanal },
]
