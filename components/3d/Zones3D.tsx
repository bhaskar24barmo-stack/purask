"use client";

import { Suspense } from "react";
import { useTexture } from "@react-three/drei";
import { PROTOTYPE_PRODUCTS, type PuraskProduct } from "@/lib/catalog";
import { PuraskEmblem3D } from "./PuraskEmblem3D";
import { GarmentSculpture3D } from "./GarmentSculpture3D";

interface Zones3DProps {
  onSelectProduct: (product: PuraskProduct) => void;
}

function GalleryPanel({
  url,
  position,
  rotation = [0, 0, 0],
  size = [4.4, 2.5],
}: {
  url: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: [number, number];
}) {
  const texture = useTexture(url);
  return (
    <group position={position} rotation={rotation}>
      {/* Backing graphite monolith */}
      <mesh position={[0, 0, -0.08]}>
        <boxGeometry args={[size[0] + 0.24, size[1] + 0.24, 0.12]} />
        <meshStandardMaterial color="#171717" metalness={0.75} roughness={0.28} />
      </mesh>
      {/* Illuminated campaign frame */}
      <mesh>
        <planeGeometry args={size} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

function ArchiveAndCampaignPanels() {
  return (
    <>
      {/* ZONE 02 — THE ARCHIVE (z = -30) */}
      <group position={[0, 0, -30]}>
        <GalleryPanel
          url="/frames/walk/poster.webp"
          position={[-3.4, 0.8, 2]}
          rotation={[0, 0.28, 0]}
        />
        <GalleryPanel
          url="/frames/fabric/poster.webp"
          position={[3.4, 0.8, -1]}
          rotation={[0, -0.28, 0]}
        />
        <GalleryPanel
          url="/frames/showroom/poster.webp"
          position={[-3.2, 0.8, -6]}
          rotation={[0, 0.24, 0]}
        />
        <GalleryPanel
          url="/frames/studio/poster.webp"
          position={[3.2, 0.8, -9]}
          rotation={[0, -0.24, 0]}
        />
      </group>

      {/* ZONE 04 — THE CAMPAIGN (z = -90) */}
      <group position={[0, 0, -90]}>
        <GalleryPanel
          url="/brand/model-photo-ref.png"
          position={[-2.9, 0.9, 1]}
          rotation={[0, 0.2, 0]}
          size={[3.6, 3.6]}
        />
        <GalleryPanel
          url="/brand/hoodie-embroidery-ref.png"
          position={[2.9, 0.9, -2]}
          rotation={[0, -0.2, 0]}
          size={[3.6, 3.6]}
        />
      </group>
    </>
  );
}

export function Zones3D({ onSelectProduct }: Zones3DProps) {
  return (
    <group>
      {/* OPENING PORTAL GATE (z = 8) */}
      <group position={[0, 0.4, 8]}>
        <mesh>
          <torusGeometry args={[3.1, 0.09, 16, 72]} />
          <meshStandardMaterial color="#C8C8C8" metalness={0.96} roughness={0.14} />
        </mesh>
        <PuraskEmblem3D position={[0, 0, 0]} scale={0.62} />
      </group>

      {/* ZONE 01 — THE VOID (z = 0) */}
      <group position={[0, 0, 0]}>
        <PuraskEmblem3D position={[0, 0.7, -3.5]} scale={1.15} />
        <mesh position={[-3.6, 0.8, -3]}>
          <boxGeometry args={[0.9, 5.2, 0.9]} />
          <meshStandardMaterial color="#171717" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[3.6, 0.8, -3]}>
          <boxGeometry args={[0.9, 5.2, 0.9]} />
          <meshStandardMaterial color="#171717" metalness={0.6} roughness={0.35} />
        </mesh>
      </group>

      {/* ZONE 02 (Archive) & ZONE 04 (Campaign) textured monoliths */}
      <Suspense fallback={null}>
        <ArchiveAndCampaignPanels />
      </Suspense>

      {/* ZONE 03 — THE COLLECTION (z = -60) */}
      <group position={[0, 0, -60]}>
        <pointLight position={[0, 3.5, 0]} intensity={14} color="#F1F0EC" distance={18} />
        <GarmentSculpture3D
          silhouette={PROTOTYPE_PRODUCTS[0].silhouette}
          colorHex="#080808"
          position={[-3.0, 0.1, 1.5]}
          onClick={() => onSelectProduct(PROTOTYPE_PRODUCTS[0])}
        />
        <GarmentSculpture3D
          silhouette={PROTOTYPE_PRODUCTS[1].silhouette}
          colorHex="#F1F0EC"
          position={[0, 0.1, -1.5]}
          onClick={() => onSelectProduct(PROTOTYPE_PRODUCTS[1])}
        />
        <GarmentSculpture3D
          silhouette={PROTOTYPE_PRODUCTS[2].silhouette}
          colorHex="#171717"
          position={[3.0, 0.1, 1.5]}
          onClick={() => onSelectProduct(PROTOTYPE_PRODUCTS[2])}
        />
      </group>

      {/* ZONE 05 — THE STORE (z = -120) */}
      <group position={[0, 0, -120]}>
        <pointLight position={[0, 4, -2]} intensity={18} color="#C8C8C8" distance={22} />
        {PROTOTYPE_PRODUCTS.map((prod, idx) => {
          const x = (idx - 1.5) * 2.4;
          const z = idx === 1 || idx === 2 ? -2.2 : 0.4;
          return (
            <GarmentSculpture3D
              key={prod.id}
              silhouette={prod.silhouette}
              colorHex={prod.colors[idx % prod.colors.length].hex}
              position={[x, 0.05, z]}
              scale={0.88}
              onClick={() => onSelectProduct(prod)}
            />
          );
        })}
      </group>

      {/* ZONE 06 — THE EXIT (z = -150) */}
      <group position={[0, 0.5, -152]}>
        <mesh>
          <torusGeometry args={[3.4, 0.1, 16, 72]} />
          <meshStandardMaterial
            color="#C8C8C8"
            metalness={0.96}
            roughness={0.14}
            emissive="#C8C8C8"
            emissiveIntensity={0.18}
          />
        </mesh>
        <PuraskEmblem3D position={[0, 0, -1.5]} scale={0.95} />
      </group>
    </group>
  );
}
