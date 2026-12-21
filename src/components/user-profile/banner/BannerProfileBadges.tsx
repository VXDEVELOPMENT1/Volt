import { IUserCurrentBadgeData } from '@volt/renderer';
import { FC, useMemo, useState } from 'react';
import { LocalizeBadgeDescription, LocalizeBadgeName, LocalizeText } from '../../../api';
import { LayoutBadgeImageView } from '../../../common';

interface BannerProfileBadgesProps {
    isTouch: boolean;
    userBadges: IUserCurrentBadgeData[];
}

const RARITY_NAMES = ['common', 'common', 'rare', 'epic', 'mythical', 'legendary', 'unique'];

export const BannerProfileBadges: FC<BannerProfileBadgesProps> = ({ isTouch, userBadges }) => {
    const [openSlot, setOpenSlot] = useState<number | null>(null);
    const badges = useMemo(() => [...userBadges].filter((badge) => !!badge.badgeCode).sort((first, second) => first.slotId - second.slotId), [userBadges]);

    if (!badges.length) return null;

    return (
        <div className="volt-banner-profile__badges">
            {badges.map((badge) => {
                const rarity = RARITY_NAMES[badge.badgeRarityId] ?? 'common';
                const description = LocalizeBadgeDescription(badge.badgeCode);
                const isOpen = openSlot === badge.slotId;

                return (
                    <button
                        key={badge.slotId}
                        type="button"
                        className={`volt-banner-profile__badge${isOpen ? ' is-open' : ''}`}
                        aria-label={LocalizeBadgeName(badge.badgeCode)}
                        aria-expanded={isOpen}
                        onMouseEnter={isTouch ? undefined : () => setOpenSlot(badge.slotId)}
                        onMouseLeave={isTouch ? undefined : () => setOpenSlot(null)}
                        onFocus={isTouch ? undefined : () => setOpenSlot(badge.slotId)}
                        onBlur={() => setOpenSlot(null)}
                        onClick={() => setOpenSlot(isOpen ? null : badge.slotId)}
                    >
                        <LayoutBadgeImageView badgeCode={badge.badgeCode} />
                        {isOpen && (
                            <span className="volt-banner-profile__badge-details" role="tooltip">
                                <span className="volt-banner-profile__badge-name">{LocalizeBadgeName(badge.badgeCode)}</span>
                                {description && <span className="volt-banner-profile__badge-description">{description}</span>}
                                <span className={`volt-banner-profile__badge-rarity is-${rarity}`}>
                                    {LocalizeText('badge.rarity.badge', ['rarity'], [LocalizeText(`badge.rarity.${rarity}`)])}
                                </span>
                                {badge.ownerCount > 0 && badge.ownerCount < 1000 && (
                                    <span className="volt-banner-profile__badge-owners">
                                        {LocalizeText('badge.owner_count', ['count'], [badge.ownerCount.toString()])}
                                    </span>
                                )}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
};
