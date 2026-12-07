// @ts-nocheck
"use client";

import { LDFModal } from "@/components/ui/ldf-modal";
import { getPartnerLogo, type SupplierVideoAd } from "@/lib/constants";
import { useActiveVideoAds } from "@/stores/adsStore";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  Pause,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const CAROUSEL_ROTATION_SECONDS = 6;

interface ClientSidebarPromoShowcaseProps {
  collapsed?: boolean;
  onNavigate?: () => void;
  className?: string;
}

export default function ClientSidebarPromoShowcase({
  collapsed = false,
  onNavigate,
  className,
}: ClientSidebarPromoShowcaseProps) {
  const ads = useActiveVideoAds("client");
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [progress, setProgress] = useState(0);
  const [hasVideoError, setHasVideoError] = useState(false);
  const [detailAd, setDetailAd] = useState<SupplierVideoAd | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const safeIndex = ads.length > 0 ? activeIndex % ads.length : 0;
  const currentAd: SupplierVideoAd | null = ads[safeIndex] || null;

  // Recale l'index si l'admin supprime ou met en pause des spots
  useEffect(() => {
    if (ads.length === 0) {
      setActiveIndex(0);
      return;
    }
    if (activeIndex >= ads.length) {
      setActiveIndex(0);
    }
  }, [ads.length, activeIndex]);

  // Réinitialise l'état vidéo au changement de spot
  useEffect(() => {
    setHasVideoError(false);
    setProgress(0);
  }, [safeIndex, currentAd?.videoSrc]);

  // Met en pause la vidéo de la sidebar quand la modale de détail est ouverte
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (detailAd) {
      v.pause();
    } else if (isPlaying) {
      v.play().catch(() => {});
    }
  }, [detailAd, isPlaying]);

  // Rotation automatique toutes les 6 secondes tant que la vidéo est en aperçu muet
  useEffect(() => {
    if (ads.length <= 1 || !isPlaying || isHovered || detailAd || !isMuted) return;

    const tickMs = 150;
    const step = (tickMs / (CAROUSEL_ROTATION_SECONDS * 1000)) * 100;
    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + step;
        if (next >= 100) {
          setActiveIndex((idx) => (idx + 1) % ads.length);
          return 0;
        }
        return next;
      });
    }, tickMs);

    return () => clearInterval(timer);
  }, [ads.length, isPlaying, isHovered, detailAd, isMuted]);

  const goToSpot = (nextIndex: number) => {
    if (ads.length === 0) return;
    setActiveIndex(((nextIndex % ads.length) + ads.length) % ads.length);
    setProgress(0);
    setIsPlaying(true);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setIsPlaying(true);
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !isMuted;
    v.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleTimeUpdate = () => {
    // En mode son activé, la barre suit la durée complète de la vidéo
    if (isMuted) return;
    const v = videoRef.current;
    if (!v || !v.duration || Number.isNaN(v.duration)) return;
    setProgress(Math.min((v.currentTime / v.duration) * 100, 100));
  };

  // ── Mode Sidebar Repliée (w-16) ───────────────────────────────────────────
  if (collapsed) {
    return (
      <>
        <div className={cn("px-2 py-2 flex justify-center", className)}>
          <button
            type="button"
            disabled={!currentAd}
            onClick={() => currentAd && setDetailAd(currentAd)}
            title={
              currentAd
                ? `Offres partenaires (${ads.length}) : ${currentAd.nom}`
                : "Aucune offre partenaire active"
            }
            className={cn(
              "group relative w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 border",
              currentAd
                ? "bg-white/[0.07] hover:bg-[#FF5E00]/20 border-white/12 hover:border-[#FF7B2E]/50 text-[#FF9E44] cursor-pointer"
                : "bg-white/[0.03] border-white/8 text-white/30 cursor-default"
            )}
          >
            <Megaphone className="w-4 h-4" />
            {ads.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-gradient-to-r from-[#FF7B2E] to-[#FF5E00] text-white text-[9px] font-bold flex items-center justify-center shadow-sm">
                {ads.length}
              </span>
            )}
            <div className="absolute left-full ml-2.5 px-2.5 py-1.5 bg-gray-900 text-white text-xs rounded-md whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 shadow-lg">
              {currentAd
                ? `Offres partenaires (${ads.length})`
                : "Aucune offre partenaire active"}
              <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-gray-900" />
            </div>
          </button>
        </div>

        <SpotDetailModal
          ad={detailAd}
          onClose={() => setDetailAd(null)}
          onNavigate={onNavigate}
        />
      </>
    );
  }

  // ── État vide discret (tous les spots "client" en pause ou supprimés) ─────
  if (!currentAd) {
    return (
      <div className={cn("px-2.5 pb-2", className)}>
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-3.5 text-center">
          <div className="w-8 h-8 rounded-xl bg-white/[0.07] border border-white/10 flex items-center justify-center mx-auto mb-2 text-[#FF9E44]/80">
            <Megaphone className="w-4 h-4" />
          </div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/75">
            Offres partenaires
          </p>
          <p className="text-[11px] leading-snug text-[#BED7FF]/55 mt-1">
            Aucune campagne active pour le moment.
          </p>
        </div>
      </div>
    );
  }

  const supplierLogo = currentAd.logo || getPartnerLogo(currentAd.nom, currentAd.fournisseurId);

  return (
    <>
      <div
        className={cn("px-2.5 pb-2", className)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <section
          aria-label="Vitrine offres partenaires"
          className="relative rounded-2xl border border-white/12 bg-gradient-to-b from-white/[0.08] to-white/[0.03] backdrop-blur-md p-2.5 shadow-[0_12px_28px_rgba(3,10,24,0.35)] overflow-hidden"
        >
          {/* Lueur orange discrète */}
          <div className="pointer-events-none absolute -top-10 -right-10 w-24 h-24 rounded-full bg-[#FF5E00]/15 blur-2xl" />

          {/* 1. Barres de progression Stories + En-tête */}
          <div className="relative z-10 space-y-2 mb-2">
            {ads.length > 1 && (
              <div className="flex gap-1" role="tablist" aria-label="Navigation des spots">
                {ads.map((ad, idx) => {
                  const barWidth =
                    idx < safeIndex ? "100%" : idx === safeIndex ? `${progress}%` : "0%";
                  return (
                    <button
                      key={ad.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === safeIndex}
                      aria-label={`Voir le spot ${ad.nom}`}
                      onClick={() => goToSpot(idx)}
                      className="h-1 flex-1 rounded-full overflow-hidden bg-white/20 cursor-pointer"
                    >
                      <div
                        className="h-full bg-gradient-to-r from-[#FF7B2E] to-[#FF5E00] transition-[width] duration-150 ease-linear rounded-full"
                        style={{ width: barWidth }}
                      />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="relative flex h-2 w-2 flex-shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF7B2E] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF5E00]" />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF9E44] truncate">
                  {ads.length > 1 ? "Offres partenaires" : "Offre du moment"}
                </span>
              </div>

              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white/10 text-white/80 border border-white/10 flex-shrink-0">
                {safeIndex + 1}/{ads.length}
              </span>
            </div>
          </div>

          {/* 2. Cadre Vidéo Compact verrouillé (identique au cadrage /login) */}
          <div
            className="relative z-10 w-full rounded-xl overflow-hidden bg-slate-950 border border-white/10 group"
            style={{ height: "124px" }}
          >
            {!hasVideoError ? (
              <video
                ref={videoRef}
                key={currentAd.videoSrc}
                src={currentAd.videoSrc}
                autoPlay
                muted={isMuted}
                loop={ads.length === 1}
                playsInline
                preload="metadata"
                onTimeUpdate={handleTimeUpdate}
                onEnded={() => goToSpot(safeIndex + 1)}
                onError={() => setHasVideoError(true)}
                onClick={togglePlay}
                className="absolute inset-0 w-full h-full object-cover cursor-pointer"
              />
            ) : (
              <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center p-3 bg-gradient-to-br from-[#133566] via-[#0B2447] to-[#071730]">
                <div className="w-11 h-11 rounded-xl bg-white p-1.5 shadow-md flex items-center justify-center">
                  <Image
                    src={supplierLogo}
                    alt={currentAd.nom}
                    width={40}
                    height={40}
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="text-[10px] font-semibold text-white/75 mt-1.5 truncate max-w-full">
                  {currentAd.nom}
                </span>
              </div>
            )}

            {/* Dégradé bas */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/65 to-transparent" />

            {/* Contrôles discrets (Haut droite) */}
            <div className="absolute top-1.5 right-1.5 z-20 flex items-center gap-1">
              {ads.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => goToSpot(safeIndex - 1)}
                    aria-label="Spot précédent"
                    className="w-5 h-5 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 backdrop-blur-sm flex items-center justify-center transition cursor-pointer"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToSpot(safeIndex + 1)}
                    aria-label="Spot suivant"
                    className="w-5 h-5 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 backdrop-blur-sm flex items-center justify-center transition cursor-pointer"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "Mettre en pause" : "Lire la vidéo"}
                className="w-5 h-5 rounded-full bg-black/55 hover:bg-black/80 text-white border border-white/15 backdrop-blur-sm flex items-center justify-center transition cursor-pointer"
              >
                {isPlaying ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5 ml-0.5" />}
              </button>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? "Activer le son" : "Couper le son"}
                className={cn(
                  "w-5 h-5 rounded-full border backdrop-blur-sm flex items-center justify-center transition cursor-pointer",
                  !isMuted
                    ? "bg-[#FF5E00] text-white border-orange-300/40"
                    : "bg-black/55 hover:bg-black/80 text-white border-white/15"
                )}
              >
                {isMuted ? <VolumeX className="w-2.5 h-2.5" /> : <Volume2 className="w-2.5 h-2.5" />}
              </button>
            </div>
          </div>

          {/* 3. Infos Fournisseur Agréé */}
          <div key={currentAd.id} className="relative z-10 mt-2 space-y-1.5 px-0.5 animate-in fade-in duration-300">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-white p-0.5 flex items-center justify-center flex-shrink-0 shadow-xs">
                <Image
                  src={supplierLogo}
                  alt={currentAd.nom}
                  width={22}
                  height={22}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <h3 className="text-xs font-bold text-white truncate leading-tight">
                    {currentAd.nom}
                  </h3>
                  <BadgeCheck className="w-3 h-3 text-[#FF9E44] flex-shrink-0" />
                </div>
                <p className="text-[10px] text-[#BED7FF]/65 truncate leading-tight">
                  {currentAd.secteur}
                </p>
              </div>
            </div>

            <p className="text-[11px] leading-snug text-[#BED7FF]/80 line-clamp-2">
              {currentAd.slogan}
            </p>

            {/* 4. CTA Orange ViFlo */}
            <button
              type="button"
              onClick={() => setDetailAd(currentAd)}
              className="w-full mt-1 py-2 px-3 rounded-xl bg-gradient-to-r from-[#FF7B2E] to-[#FF5E00] hover:from-[#FF8C42] hover:to-[#E64A00] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-orange-500/20 transition-all cursor-pointer"
            >
              <span>Découvrir l&apos;offre</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* Modale de détail / lecteur cinéma */}
      <SpotDetailModal
        ad={detailAd}
        onClose={() => setDetailAd(null)}
        onNavigate={onNavigate}
      />
    </>
  );
}

// ─── Modale Cinéma & Détails de l'offre partenaire ───────────────────────────
function SpotDetailModal({
  ad,
  onClose,
  onNavigate,
}: {
  ad: SupplierVideoAd | null;
  onClose: () => void;
  onNavigate?: () => void;
}) {
  if (!ad) return null;

  const supplierLogo = ad.logo || getPartnerLogo(ad.nom, ad.fournisseurId);

  return (
    <LDFModal open={Boolean(ad)} onClose={onClose} size="md">
      {/* En-tête Bleu Marine ViFlo */}
      <div className="-mx-6 -mt-5 mb-5 px-6 py-4 bg-gradient-to-r from-[#071730] via-[#0B2447] to-[#133566] text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-white p-1.5 flex items-center justify-center flex-shrink-0 shadow-sm">
            <Image
              src={supplierLogo}
              alt={ad.nom}
              width={40}
              height={40}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-[#FF9E44]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF9E44]">
                Fournisseur Agréé ViFlo
              </span>
              <BadgeCheck className="w-3.5 h-3.5 text-[#FF9E44] flex-shrink-0" />
            </div>
            <h2 className="text-base font-bold text-white truncate">{ad.nom}</h2>
            <p className="text-[11px] text-[#BED7FF]/75 truncate">{ad.secteur}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition flex-shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-4">
        {/* Lecteur Vidéo grand format */}
        <div
          className="relative w-full rounded-xl overflow-hidden bg-slate-950 border border-gray-200"
          style={{ height: "270px" }}
        >
          <video
            key={ad.videoSrc}
            src={ad.videoSrc}
            controls
            autoPlay
            playsInline
            className="absolute inset-0 w-full h-full object-contain bg-slate-950"
          />
        </div>

        {/* Message promotionnel */}
        <div className="rounded-xl bg-orange-50/70 border border-orange-200/80 p-3.5">
          <p className="text-sm font-semibold text-[#0B2447] leading-relaxed">
            « {ad.slogan} »
          </p>
          <p className="text-xs text-gray-600 mt-1.5">
            Fournisseur agréé du programme <strong>Vitalis FADES</strong> — éligible au financement structuré via <strong>AFG BANK CI</strong>.
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-gray-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold transition cursor-pointer"
          >
            Fermer
          </button>

          <Link
            href="/dashboard/souscripteur/demande"
            onClick={() => {
              onClose();
              onNavigate?.();
            }}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF7B2E] to-[#FF5E00] hover:from-[#FF8C42] hover:to-[#E64A00] text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-orange-500/20 transition"
          >
            <span>Initier une demande Vitalis</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </LDFModal>
  );
}
