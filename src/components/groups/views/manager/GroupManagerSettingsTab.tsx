import { GroupSavePreferencesComposer } from '@volt/renderer';
import { Dispatch, FC, SetStateAction, useCallback, useEffect, useState } from 'react';
import { IGroupData, LocalizeText, SendMessageComposer } from '../../../../api';
import typeIconRegular from '../../../../assets/images/groups/icons/grouptype_icon_0.png';
import typeIconExclusive from '../../../../assets/images/groups/icons/grouptype_icon_1.png';
import typeIconPrivate from '../../../../assets/images/groups/icons/grouptype_icon_2.png';

const STATES: string[] = ['regular', 'exclusive', 'private'];
const TYPE_ICONS: string[] = [typeIconRegular, typeIconExclusive, typeIconPrivate];

const plainText = (text: string) => text.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').trim();

interface GroupManagerSettingsTabProps {
    groupData: IGroupData;
    setGroupData: Dispatch<SetStateAction<IGroupData>>;
    setCloseAction: Dispatch<SetStateAction<{ action: () => boolean }>>;
}

export const GroupManagerSettingsTab: FC<GroupManagerSettingsTabProps> = ({ groupData, setGroupData, setCloseAction }) => {
    const [groupState, setGroupState] = useState<number>(groupData.groupState);
    const [groupDecorate, setGroupDecorate] = useState<boolean>(groupData.groupCanMembersDecorate);

    const saveSettings = useCallback(() => {
        SendMessageComposer(new GroupSavePreferencesComposer(groupData.groupId, groupState, groupDecorate ? 0 : 1));
        setGroupData((previous) => ({ ...previous, groupState, groupCanMembersDecorate: groupDecorate }));

        return true;
    }, [groupData.groupId, groupState, groupDecorate, setGroupData]);

    useEffect(() => {
        setGroupState(groupData.groupState);
        setGroupDecorate(groupData.groupCanMembersDecorate);
    }, [groupData.groupId, groupData.groupState, groupData.groupCanMembersDecorate]);

    useEffect(() => {
        setCloseAction({ action: saveSettings });

        return () => setCloseAction(null);
    }, [setCloseAction, saveSettings]);

    return (
        <div className="volt-group-manager__settings">
            {STATES.map((state, index) => (
                <button
                    key={state}
                    aria-checked={groupState === index}
                    className="volt-group-manager__option"
                    role="radio"
                    type="button"
                    onClick={() => setGroupState(index)}
                >
                    <span className={`volt-group-manager__check is-radio${groupState === index ? ' is-checked' : ''}`} />
                    <span className="volt-group-manager__option-text">
                        <span className="volt-group-manager__option-title">
                            <img alt="" draggable={false} src={TYPE_ICONS[index]} />
                            <span>{LocalizeText(`group.edit.settings.type.${state}.label`)}</span>
                        </span>
                        <span>{plainText(LocalizeText(`group.edit.settings.type.${state}.help`))}</span>
                    </span>
                </button>
            ))}
            <div className="volt-group-manager__divider" />
            <button
                aria-checked={groupDecorate}
                className="volt-group-manager__option"
                role="checkbox"
                type="button"
                onClick={() => setGroupDecorate((value) => !value)}
            >
                <span className={`volt-group-manager__check is-checkbox${groupDecorate ? ' is-checked' : ''}`} />
                <span className="volt-group-manager__option-text">
                    <span className="volt-group-manager__option-title">
                        <span>{LocalizeText('group.edit.settings.rights.caption')}</span>
                    </span>
                    <span>{plainText(LocalizeText('group.edit.settings.rights.members.help'))}</span>
                </span>
            </button>
        </div>
    );
};
