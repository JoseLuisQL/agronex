// expo/app/(productor)/certifications.tsx
// Autoevaluación inteligente de certificaciones agrícolas para productores.
// Andean Botanical Precision - Cero Emojis - Cero Em-Dashes - Offline First

import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useApp } from '../../src/context/AppProvider';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useResponsive } from '../../src/theme/useResponsive';
import { Spacing } from '../../src/theme/tokens';
import { Header, GuideStrip, SkeletonCard, MotionFadeIn } from '../../src/components/ui';
import CertificationEvaluationModule from '../../src/components/CertificationEvaluationModule';

export default function ProducerCertificationsScreen() {
  const { snapshot } = useApp();
  const { colors } = useTheme();
  const { isDesktop } = useResponsive();

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title="Certificaciones"
        subtitle="Autoevaluación de requisitos y evidencias"
        showBack
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.wrapper, isDesktop && styles.wrapperDesktop]}>
          <MotionFadeIn duration={170} distance={10}>
            <GuideStrip
              steps={[
                {
                  icon: 'shield-check',
                  title: 'Elija la certificación',
                  description: 'Seleccione institución y producto para cargar el catálogo vigente.',
                },
                {
                  icon: 'clipboard-check',
                  title: 'Marque su cumplimiento',
                  description: 'Deje pendientes los requisitos que aún no cumple.',
                },
                {
                  icon: 'file',
                  title: 'Adjunte evidencias',
                  description: 'Documentos, fotos y registros quedan guardados offline y se sincronizan.',
                },
              ]}
            />
          </MotionFadeIn>
          {snapshot ? (
            <MotionFadeIn duration={230} distance={12}>
              <CertificationEvaluationModule />
            </MotionFadeIn>
          ) : (
            <>
              <SkeletonCard height={150} />
              <SkeletonCard height={260} />
              <SkeletonCard height={260} />
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: 96,
    gap: Spacing.md,
  },
  contentDesktop: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  wrapper: {
    width: '100%',
    gap: Spacing.md,
  },
  wrapperDesktop: {
    maxWidth: 1040,
    alignSelf: 'center',
  },
});
