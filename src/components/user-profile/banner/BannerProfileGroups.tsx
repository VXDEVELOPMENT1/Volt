import { GroupInformationComposer, GroupInformationEvent, GroupInformationParser, HabboGroupEntryData } from '@volt/renderer';
import { FC, useCallback, useEffect, useState } from 'react';
import { localizeWithFallback, SendMessageComposer } from '../../../api';
import favouriteIcon from '../../../assets/images/groups/panel/group-favourite.png';
import { LayoutBadgeImageView } from '../../../common';
import { useMessageEvent } from '../../../hooks';
import { GroupDetailsPanelView } from '../../groups/views/GroupDetailsPanelView';

interface BannerProfileGroupsProps {
    groups: HabboGroupEntryData[];
    onLeaveGroup: () => void;
}

export const BannerProfileGroups: FC<BannerProfileGroupsProps> = ({ groups, onLeaveGroup }) => {
    const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
    const [groupInformation, setGroupInformation] = useState<GroupInformationParser | null>(null);
    const currentGroup = groups.find((group) => group.groupId === selectedGroupId) ?? groups[0];
    const currentGroupId = currentGroup?.groupId ?? null;

    const onGroupInformation = useCallback(
        (event: GroupInformationEvent) => {
            const parser = event.getParser();

            if (parser.id === currentGroupId && !parser.flag) setGroupInformation(parser);
        },
        [currentGroupId]
    );

    useMessageEvent<GroupInformationEvent>(GroupInformationEvent, onGroupInformation);

    useEffect(() => {
        setGroupInformation(null);

        if (currentGroupId) SendMessageComposer(new GroupInformationComposer(currentGroupId, false));
    }, [groups, currentGroupId]);

    const onLeft = () => {
        onLeaveGroup();

        if (currentGroupId) SendMessageComposer(new GroupInformationComposer(currentGroupId, false));
    };

    return (
        <div className="volt-banner-profile__groups">
            <div className="volt-banner-profile__group-list has-classic-scrollbar">
                {groups.map((group) => (
                    <button
                        key={group.groupId}
                        type="button"
                        title={group.groupName}
                        aria-pressed={currentGroupId === group.groupId}
                        className={`volt-banner-profile__group-tile${currentGroupId === group.groupId ? ' is-selected' : ''}`}
                        onClick={() => setSelectedGroupId(group.groupId)}
                    >
                        <LayoutBadgeImageView badgeCode={group.badgeCode} isGroup />
                        {group.favourite && <img className="volt-banner-profile__group-star" src={favouriteIcon} alt="" draggable={false} />}
                    </button>
                ))}
            </div>
            <div className="volt-banner-profile__group-panel has-classic-scrollbar">
                {groupInformation?.id === currentGroupId && currentGroup ? (
                    <GroupDetailsPanelView group={groupInformation} onLeft={onLeft} />
                ) : (
                    <div className="volt-banner-profile__empty">{localizeWithFallback('profile.banner.loading', 'Yükleniyor...')}</div>
                )}
            </div>
        </div>
    );
};
