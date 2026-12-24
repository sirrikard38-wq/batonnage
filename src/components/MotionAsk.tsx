import React from 'react';
import { Modal, View } from 'react-native';
import { useT } from '../i18n';
import { C } from '../theme';
import { MotionDemo } from './MotionDemo';
import { Btn, H, T, useLines } from './ui';

/**
 * Pitanje za pokret mobitela odmah nakon naslova (samo iPhone/iPad, i samo dok nije odlučeno). „Dopusti” je dodir koji
 * iPhone traži da bi pokazao svoje pitanje; „Ne” isključi „Pristup pokretu” u postavkama, pa se više ne pita.
 */
export function MotionAsk({ visible, onAllow, onRefuse }: { visible: boolean; onAllow: () => void; onRefuse: () => void }) {
  const { t } = useT();
  const lines = useLines();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onRefuse}>
      <View style={{ flex: 1, backgroundColor: 'rgba(8,4,8,0.78)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View style={{ width: '100%', maxWidth: 360, backgroundColor: C.panel, borderRadius: 22, borderWidth: 1, borderColor: lines.box, padding: 22, gap: 14, alignItems: 'center' }}>
          <H size={22} center>{t('motionAskTitle')}</H>
          <MotionDemo width={200} />
          <T size={14} color={C.text2} center>{t('motionAskText')}</T>
          <View style={{ alignSelf: 'stretch', gap: 10 }}>
            {/* (bez kapljica: one odgode radnju, a iPhone pitanje dopušta samo u samom dodiru) */}
            <Btn label={t('motionAllow')} onPress={onAllow} drip={0} />
            <Btn label={t('no')} kind="ghost" onPress={onRefuse} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
