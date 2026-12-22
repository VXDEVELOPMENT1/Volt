import { GroupSaveBadgeComposer } from '@volt/renderer';
import { Dispatch, FC, SetStateAction, useCallback, useEffect, useState } from 'react';
import { GroupBadgePart, IGroupData, LocalizeText, localizeWithFallback, SendMessageComposer } from '../../../../api';
import badgePartAdd from '../../../../assets/images/groups/native/badge_part_add.png';
import badgePartEmpty from '../../../../assets/images/groups/native/badge_part_empty.png';
import { LayoutBadgeImageView } from '../../../../common';
import { useGroup } from '../../../../hooks';
import { useGroupAlert } from '../GroupNativeAlertView';
import { groupColorStyle } from './groupColorStyle';

const POSITIONS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

interface GroupManagerBadgeTabProps {
    groupData: IGroupData;
    setGroupData: Dispatch<SetStateAction<IGroupData>>;
    setCloseAction: Dispatch<SetStateAction<{ action: () => boolean }>>;
}

export const GroupManagerBadgeTab: FC<GroupManagerBadgeTabProps> = ({ groupData, setGroupData, setCloseAction }) => {
    const [badgeParts, setBadgeParts] = useState<GroupBadgePart[]>(null);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const { groupCustomize = null } = useGroup();
    const showAlert = useGroupAlert();

    const getColorId = (part: GroupBadgePart) => {
        const colors = groupCustomize?.badgePartColors ?? [];

        return !colors.length || colors.some((color) => color.id === part.color) ? part.color : colors[0].id;
    };

    const setPartProperty = (partIndex: number, property: 'key' | 'color' | 'position', value: number) => {
        const next = [...badgeParts];
        const part = next[partIndex];
        const changed = new GroupBadgePart(part.type, part.key, getColorId(part), part.position);

        changed[property] = value;
        next[partIndex] = changed;

        setBadgeParts(next);

        if (property === 'key') setSelectedIndex(-1);
    };

    const saveBadge = useCallback(() => {
        if (!badgeParts || !badgeParts.length) return false;

        const badge = GroupBadgePart.serialize(badgeParts, groupCustomize);

        if (!badge) {
            showAlert({ title: LocalizeText('group.edit.error.title'), message: localizeWithFallback('group.edit.error.no.badge.base', 'Choose a base for the badge.') });

            return false;
        }

        SendMessageComposer(new GroupSaveBadgeComposer(groupData.groupId, badge));
        setGroupData((previous) => ({ ...previous, groupBadgeParts: badgeParts }));

        return true;
    }, [groupData.groupId, badgeParts, groupCustomize, setGroupData, showAlert]);

    useEffect(() => {
        setBadgeParts(groupData.groupBadgeParts ? [...groupData.groupBadgeParts] : null);
        setSelectedIndex(-1);
    }, [groupData.groupId, groupData.groupBadgeParts]);

    useEffect(() => {
        setCloseAction({ action: saveBadge });

        return () => setCloseAction(null);
    }, [setCloseAction, saveBadge]);

    if (!groupCustomize || !badgeParts || !badgeParts.length) return null;

    const renderLayers = () =>
        badgeParts.map((part, partIndex) => {
            const isBase = part.type === GroupBadgePart.BASE;
            const preview = part.getPreviewCode(groupCustomize);

            return (
                <div key={partIndex} className={`volt-group-manager__layer${isBase ? ' is-base' : ''}`}>
                    <button
                        className="volt-group-manager__layer-part"
                        title={LocalizeText(isBase ? 'group.edit.badge.base' : 'group.edit.badge.symbol')}
                        type="button"
                        onClick={() => setSelectedIndex(partIndex)}
                    >
                        {preview ? <LayoutBadgeImageView badgeCode={preview} isGroup /> : <img alt="" draggable={false} src={badgePartAdd} />}
                    </button>
                    {!isBase && (
                        <div className="volt-group-manager__positions" title={LocalizeText('group.edit.badge.position')}>
                            {POSITIONS.map((position) => (
                                <button
                                    key={position}
                                    aria-pressed={part.position === position}
                                    className={`volt-group-manager__position${part.position === position ? ' is-selected' : ''}`}
                                    type="button"
                                    onClick={() => setPartProperty(partIndex, 'position', position)}
                                />
                            ))}
                        </div>
                    )}
                    <div className="volt-group-manager__part-colors" title={LocalizeText('group.edit.badge.colors')}>
                        {groupCustomize.badgePartColors.map((item) => (
                            <button
                                key={item.id}
                                aria-pressed={getColorId(part) === item.id}
                                className={`volt-group-manager__chip is-small${getColorId(part) === item.id ? ' is-selected' : ''}`}
                                style={groupColorStyle(item.color)}
                                type="button"
                                onClick={() => setPartProperty(partIndex, 'color', item.id)}
                            />
                        ))}
                    </div>
                </div>
            );
        });

    const renderPicker = () => {
        const selected = badgeParts[selectedIndex];
        const isSymbol = selected.type === GroupBadgePart.SYMBOL;
        const items = isSymbol ? groupCustomize.badgeSymbols : groupCustomize.badgeBases;

        return (
            <div className="volt-group-manager__picker">
                <div className="volt-group-manager__label">{LocalizeText('group.edit.badge.pick.symbol')}</div>
                <div className="volt-group-manager__picker-grid">
                    {isSymbol && (
                        <button
                            className={`volt-group-manager__picker-item${selected.key === 0 ? ' is-selected' : ''}`}
                            type="button"
                            onClick={() => setPartProperty(selectedIndex, 'key', 0)}
                        >
                            <img alt="" draggable={false} src={badgePartEmpty} />
                        </button>
                    )}
                    {items.map((item) => (
                        <button
                            key={item.id}
                            className={`volt-group-manager__picker-item${selected.key === item.id ? ' is-selected' : ''}`}
                            type="button"
                            onClick={() => setPartProperty(selectedIndex, 'key', item.id)}
                        >
                            <LayoutBadgeImageView badgeCode={GroupBadgePart.getCode(selected.type, item.code, getColorId(selected), selected.position)} isGroup />
                        </button>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="volt-group-manager__badge">
            <div className="volt-group-manager__badge-preview">
                <LayoutBadgeImageView badgeCode={GroupBadgePart.getBadgeCode(badgeParts, groupCustomize)} isGroup />
            </div>
            <div className="volt-group-manager__badge-list has-classic-scrollbar">{selectedIndex >= 0 && badgeParts[selectedIndex] ? renderPicker() : renderLayers()}</div>
        </div>
    );
};
