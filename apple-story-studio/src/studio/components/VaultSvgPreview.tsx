import React from 'react';
import {
  computeCharacterViewBox,
  type CharacterFraming,
} from '../../engine/expressionPaths';
import { FaceExpressionOverlay } from '../../engine/CharacterRig';
import {
  resolveVariantColors,
  WEBSITE_FONTS,
  type SvgStyleVariant,
  type VaultAssetItem,
} from '../../registry/vaultCatalog';
import type { EmotionState } from '../../schema/story.schema';

export interface VaultSvgPreviewProps {
  item: VaultAssetItem;
  styleVariant?: SvgStyleVariant;
  emotion?: EmotionState;
  framing?: CharacterFraming;
  facing?: 'left' | 'right';
  bubbleText?: string;
  className?: string;
}

export const VaultSvgPreview: React.FC<VaultSvgPreviewProps> = ({
  item,
  styleVariant = 'cutout',
  emotion = 'smile',
  framing = 'full',
  facing = 'right',
  bubbleText = '',
  className,
}) => {
  const { ink, backingFill } = resolveVariantColors(styleVariant);
  const vb =
    item.kind === 'character' && item.character
      ? computeCharacterViewBox(item.character, framing)
      : item.viewBox;

  const [vx, vy, vw, vh] = vb;
  const isBubble = item.id === 'fx_bubble_speech' || item.id === 'fx_bubble_thought';

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${className ?? ''}`}
      style={{
        transform: facing === 'left' ? 'scaleX(-1)' : undefined,
      }}
    >
      <svg
        viewBox={`${vx} ${vy} ${vw} ${vh}`}
        overflow="hidden"
        className="h-full w-full overflow-hidden"
      >
        {item.kind === 'character' && item.character && (
          <>
            {item.character.armLeftBackingPath && (
              <path d={item.character.armLeftBackingPath} fill={backingFill} />
            )}
            <path d={item.character.backingPath} fill={backingFill} />
            {item.character.armRightBackingPath && (
              <path d={item.character.armRightBackingPath} fill={backingFill} />
            )}
            {item.character.armLeftPath && (
              <path d={item.character.armLeftPath} fill={ink} fillRule="evenodd" />
            )}
            <path d={item.character.bodyPath} fill={ink} fillRule="evenodd" />
            {item.character.armRightPath && (
              <path d={item.character.armRightPath} fill={ink} fillRule="evenodd" />
            )}
            <FaceExpressionOverlay
              asset={item.character}
              emotion={emotion}
              isBlinking={false}
              mouthOpenAmount={0}
              frame={14}
              ink={ink}
              backingFill={backingFill}
            />
          </>
        )}

        {item.kind === 'vehicle' && item.vehicle && (
          <>
            <path d={item.vehicle.backingPath} fill={backingFill} />
            <path d={item.vehicle.chassisPath} fill={ink} fillRule="evenodd" />
            <path d={item.vehicle.wheelRearPath} fill={ink} fillRule="evenodd" />
            <path d={item.vehicle.wheelFrontPath} fill={ink} fillRule="evenodd" />
          </>
        )}

        {item.kind === 'sun' && item.sun && (
          <>
            <path d={item.sun.backingPath} fill={backingFill} />
            <path d={item.sun.corePath} fill={ink} fillRule="evenodd" />
            <path d={item.sun.raysPath} fill={ink} fillRule="evenodd" />
          </>
        )}

        {item.kind === 'dog' && item.dog && (
          <>
            <path d={item.dog.backingPath} fill={backingFill} />
            <path d={item.dog.bodyPath} fill={ink} fillRule="evenodd" />
            <path d={item.dog.tailPath} fill={ink} fillRule="evenodd" />
          </>
        )}

        {item.kind === 'simple' && item.simple && (
          <>
            <path d={item.simple.backingPath} fill={backingFill} />
            <path d={item.simple.path} fill={ink} fillRule="evenodd" />
          </>
        )}
      </svg>

      {isBubble && bubbleText.trim() && (
        <div
          className="pointer-events-none absolute inset-x-[22%] top-[20%] bottom-[36%] flex items-center justify-center text-center leading-[1.15] font-semibold"
          style={{
            fontFamily: WEBSITE_FONTS.hand,
            color: ink,
            transform: facing === 'left' ? 'scaleX(-1)' : undefined,
            fontSize: 'clamp(11px, 1.1vw, 15px)',
          }}
        >
          {bubbleText}
        </div>
      )}
    </div>
  );
};
