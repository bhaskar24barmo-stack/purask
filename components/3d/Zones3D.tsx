"use client";

import { Suspense } from "react";
import { useTexture } from "@react-three/drei";
import { PROTOTYPE_PRODUCTS, type PuraskProduct } from "@/lib/catalog";
import { IMAGE_REGISTRY } from "@/lib/image-registry";
import { PuraskEmblem3D } from "./PuraskEmblem3D";
import { PhotoSculpture3D } from "./PhotoSculpture3D";

interface Zones3DProps {
  onSelectProduct: (product: PuraskProduct) => void;
}

function GalleryPanel({
  url,
  position,
  rotation = [0, 0, 0],
  size = [4.2, 2.8],
}: {
  url: string;
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: [number, number];
}) {
  const texture = useTexture(url);
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.08]}>
        <boxGeometry args={[size[0] + 0.24, size[1] + 0.24, 0.12]} />
        <meshStandardMaterial color="#171717" metalness={0.82} roughness={0.22} />
      </mesh>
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
      {/* ZONE 01 — PURASK Chrome Lockup Monolith */}
      <GalleryPanel
        url="/brand/purask-chrome-lockup.jpg"
        position={[0, 2.9, -4.5]}
        size={[5.4, 1.8]}
      />

      {/* ZONE 02 — THE ARCHIVE (z = -30): Real Editorial Campaign Shots */}
      <group position={[0, 0, -30]}>
        <GalleryPanel
          url={IMAGE_REGISTRY.campaigns.neonVoid}
          position={[-3.5, 0.85, 2]}
          rotation={[0, 0.28, 0]}
        />
        <GalleryPanel
          url={IMAGE_REGISTRY.campaigns.darkLuxury}
          position={[3.5, 0.85, -1]}
          rotation={[0, -0.28, 0]}
          size={[3.2, 4.0]}
        />
        <GalleryPanel
          url={IMAGE_REGISTRY.campaigns.portalBack}
          position={[-3.3, 0.85, -6]}
          rotation={[0, 0.24, 0]}
        />
        <GalleryPanel
          url={IMAGE_REGISTRY.campaigns.groupLook}
          position={[3.3, 0.85, -9]}
          rotation={[0, -0.24, 0]}
          size={[3.4, 4.0]}
        />
      </group>

      {/* ZONE 04 — THE CAMPAIGN (z = -90): Women's, Techwear & Fabric Detail Shots */}
      <group position={[0, 0, -90]}>
        <GalleryPanel
          url={IMAGE_REGISTRY.products.womenStreet}
          position={[-3.1, 0.9, 1]}
          rotation={[0, 0.22, 0]}
          size={[3.2, 4.0]}
        />
        <GalleryPanel
          url={IMAGE_REGISTRY.products.techwearHero}
          position={[3.1, 0.9, -2]}
          rotation={[0, -0.22, 0]}
          size={[3.2, 4.0]}
        />
        <GalleryPanel
          url={IMAGE_REGISTRY.details.fleece}
          position={[-2.9, 0.8, -6.5]}
          rotation={[0, 0.2, 0]}
          size={[2.8, 2.8]}
        />
        <GalleryPanel
          url={IMAGE_REGISTRY.details.starEmbroidery}
          position={[2.9, 0.8, -8.5]}
          rotation={[0, -0.2, 0]}
          size={[2.8, 2.8]}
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
        <PuraskEmblem3D position={[0, 0.3, -3.2]} scale={0.9} />
        <mesh position={[-3.8, 0.8, -3]}>
          <boxGeometry args={[0.9, 5.2, 0.9]} />
          <meshStandardMaterial color="#171717" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[3.8, 0.8, -3]}>
          <boxGeometry args={[0.9, 5.2, 0.9]} />
          <meshStandardMaterial color="#171717" metalness={0.6} roughness={0.35} />
        </mesh>
      </group>

      {/* ZONE 01/02/04 Textured Lookbook Monoliths */}
      <Suspense fallback={null}>
        <ArchiveAndCampaignPanels />
      </Suspense>

      {/* ZONE 03 — THE COLLECTION (z = -60): Floating 3D Real Lookbook Pedestals */}
      <group position={[0, 0, -60]}>
        <pointLight position={[0, 3.5, 0]} intensity={14} color="#F1F0EC" distance={18} />
        <PhotoSculpture3D
          frontUrl={PROTOTYPE_PRODUCTS[0].images.main}
          backUrl={PROTOTYPE_PRODUCTS[0].images.back}
          position={[-3.0, 0.25, 1.5]}
          onClick={() => onSelectProduct(PROTOTYPE_PRODUCTS[0])}
        />
        <PhotoSculpture3D
          frontUrl={PROTOTYPE_PRODUCTS[1].images.main}
          backUrl={PROTOTYPE_PRODUCTS[1].images.back}
          position={[0, 0.25, -1.5]}
          onClick={() => onSelectProduct(PROTOTYPE_PRODUCTS[1])}
        />
        <PhotoSculpture3D
          frontUrl={PROTOTYPE_PRODUCTS[2].images.main}
          backUrl={PROTOTYPE_PRODUCTS[2].images.back}
          position={[3.0, 0.25, 1.5]}
          onClick={() => onSelectProduct(PROTOTYPE_PRODUCTS[2])}
        />
      </group>

      {/* ZONE 05 — THE STORE (z = -120): Interactive 3D Real Product Showcase */}
      <group position={[0, 0, -120]}>
        <pointLight position={[0, 4, -2]} intensity={18} color="#C8C8C8" distance={22} />
        {PROTOTYPE_PRODUCTS.slice(0, 4).map((prod, idx) => {
          const x = (idx - 1.5) * 2.5;
          const z = idx === 1 || idx === 2 ? -2.2 : 0.4;
          return (
            <PhotoSculpture3D
              key={prod.id}
              frontUrl={prod.images.main}
              backUrl={prod.images.back}
              position={[x, 0.2, z]}
              scale={0.86}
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
