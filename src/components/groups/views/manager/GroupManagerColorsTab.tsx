import { GroupSaveColorsComposer } from '@volt/renderer';
import { Dispatch, FC, SetStateAction, useCallback, useEffect, useState } from 'react';
import { IGroupData, LocalizeText, SendMessageComposer } from '../../../../api';
import { useGroup } from '../../../../hooks';
import { useGroupAlert } from '../GroupNativeAlertView';
import { groupColorStyle } from './groupColorStyle';

interface GroupManagerColorsTabProps {
    groupData: IGroupData;
    setGroupData: Dispatch<SetStateAction<IGroupData>>;
    setCloseAction: Dispatch<SetStateAction<{ action: () => boolean }>>;
}

export const GroupManagerColorsTab: FC<GroupManagerColorsTabProps> = ({ groupData, setGroupData, setCloseAction }) => {
    const [colors, setColors] = useState<number[]>(null);
    const { groupCustomize = null } = useGroup();
    const showAlert = useGroupAlert();

    const getGroupColor = (colorIndex: number) => {
        const list = colorIndex === 0 ? groupCustomize?.groupColorsA : groupCustomize?.groupColorsB;

        return list?.find((color) => color.id === colors?.[colorIndex])?.color ?? 'ffffff';
    };

    const selectColor = (colorIndex: number, colorId: number) =>
        setColors((previous) => {
            const next = [...previous];

            next[colorIndex] = colorId;

            return next;
        });

    const saveColors = useCallback(() => {
        if (!colors || !groupCustomize?.groupColorsA?.some((color) => color.id === colors[0]) || !groupCustomize?.groupColorsB?.some((color) => color.id === colors[1])) {
            showAlert({ title: LocalizeText('group.edit.error.title'), message: LocalizeText('group.edit.error.no.color.selected') });

            return false;
        }

        SendMessageComposer(new GroupSaveColorsComposer(groupData.groupId, colors[0], colors[1]));
        setGroupData((previous) => ({ ...previous, groupColors: [...colors] }));

        return true;
    }, [groupData.groupId, colors, groupCustomize, setGroupData, showAlert]);

    useEffect(() => setColors(groupData.groupColors ? [...groupData.groupColors] : null), [groupData.groupId, groupData.groupColors]);

    useEffect(() => {
        setCloseAction({ action: saveColors });

        return () => setCloseAction(null);
    }, [setCloseAction, saveColors]);

    if (!colors) return null;

    const renderPalette = (colorIndex: number, label: string, list: { id: number; color: string }[]) => (
        <div className="volt-group-manager__palette">
            <div className="volt-group-manager__label">{label}</div>
            <div className="volt-group-manager__palette-grid has-classic-scrollbar">
                {(list ?? []).map((item) => (
                    <button
                        key={item.id}
                        aria-pressed={colors[colorIndex] === item.id}
                        className={`volt-group-manager__chip${colors[colorIndex] === item.id ? ' is-selected' : ''}`}
                        style={groupColorStyle(item.color)}
                        type="button"
                        onClick={() => selectColor(colorIndex, item.id)}
                    />
                ))}
            </div>
        </div>
    );

    return (
        <div className="volt-group-manager__colors">
            <div className="volt-group-manager__color-preview">
                <div className="volt-group-manager__label">{LocalizeText('group.edit.color.guild.color')}</div>
                <div className="volt-group-manager__swatch-pair">
                    <span style={groupColorStyle(getGroupColor(0))} />
                    <span style={groupColorStyle(getGroupColor(1))} />
                </div>
            </div>
            {renderPalette(0, LocalizeText('group.edit.color.primary.color'), groupCustomize?.groupColorsA)}
            {renderPalette(1, LocalizeText('group.edit.color.secondary.color'), groupCustomize?.groupColorsB)}
        </div>
    );
};
