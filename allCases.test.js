import fs from 'fs/promises';
import { processContent } from '../src/services/llmAdapter.js';

// Casos de validación (equivalente a CASOS_VALIDACION en Python)
const VALIDATION_CASES = {
  empresarial: {
    encabezado: 'Nuestra organización supera los 15,000 usuarios registrados',
    material:
      'Con inmensa satisfacción comunicamos que nuestra organización ha superado la significativa marca de 15,000 usuarios registrados activos. Este hito refleja no solo nuestro desarrollo continuo, sino también la credibilidad que nuestros miembros depositan en nuestras plataformas digitales. A lo largo de este período hemos trabajado constantemente para desarrollar herramientas vanguardistas que verdaderamente generen impacto. Valoramos a cada usuario que integra esta extraordinaria red y ratificamos nuestro propósito de continuar evolucionando constantemente para proporcionar la experiencia más satisfactoria.',
    target_platforms: ['facebook', 'instagram', 'linkedin', 'tiktok', 'whatsapp'],
  },
  lanzamiento: {
    encabezado: 'Debut de InnovatePro 3.0: Tu compañero digital avanzado',
    material:
      'En este momento nos complace revelar InnovatePro 3.0, una pioneera plataforma digital que fusiona machine learning con experiencia de usuario excepcional. Las funcionalidades renovadas comprenden: procesamiento de lenguaje natural mejorado, algoritmos adaptativos individualizados, conectividad con más de 75 herramientas profesionales, y una arquitectura completamente reimaginada. InnovatePro 3.0 se adapta a tus patrones de trabajo y gustos para brindarte recomendaciones inteligentes que genuinamente optimizan tu eficiencia. Accesible inmediatamente en todas las tiendas digitales con un período de evaluación gratuito de 45 días.',
    target_platforms: ['facebook', 'instagram', 'linkedin', 'tiktok', 'whatsapp'],
  },
  actividad: {
    encabezado: 'Congreso DigitalNext 2025: La revolución digital comienza ahora',
    material:
      'Te convocamos al evento más relevante del año en transformación digital: DigitalNext 2025. Participa junto a más de 3,500 especialistas, innovadores y directivos del sector los días 22-24 de abril en el Complejo Empresarial InnovaSpace. Durante tres jornadas intensivas analizaremos las tendencias emergentes en machine learning, criptomonedas, tecnología sostenible y el porvenir del trabajo remoto. Participarán ponentes globales de Amazon, Meta, SpaceX y empresas emergentes revolucionarias. Incluye talleres especializados, conexiones profesionales exclusivas y acceso a demostraciones de innovaciones disruptivas. Registro anticipado hasta el 15 de febrero con 50% de descuento.',
    target_platforms: ['facebook', 'instagram', 'linkedin', 'tiktok', 'whatsapp'],
  },
};

/**
 * Muestra resumen detallado de un caso específico
 * @param {string} caseName - Nombre del caso
 * @param {Object} results - Resultados de la transformación
 */
function showCaseSummary(caseName, results) {
  const testCase = VALIDATION_CASES[caseName];

  console.log(`\n📋 CASO: ${caseName.toUpperCase()}`);
  console.log('='.repeat(60));
  console.log(`📝 Encabezado: ${testCase.encabezado.substring(0, 50)}...`);
  console.log('='.repeat(60));

  // Resumen por plataforma digital
  console.log('\n📊 RESUMEN POR PLATAFORMA DIGITAL:');
  for (const [platform, content] of Object.entries(results)) {
    if (!platform.startsWith('_')) {
      const charCount = content.character_count || 'N/A';
      const hashtagsCount = (content.hashtags || []).length;
      const tone = content.tone || 'N/A';

      console.log(`\n🔹 ${platform.toUpperCase()}:`);
      console.log(`   📏 ${charCount} caracteres | 🏷️  ${hashtagsCount} etiquetas | 🎭 ${tone}`);

      // Campos específicos por plataforma
      if (platform === 'instagram' && content.suggested_image_prompt) {
        const imagePrompt =
          content.suggested_image_prompt.length > 70
            ? content.suggested_image_prompt.substring(0, 70) + '...'
            : content.suggested_image_prompt;
        console.log(`   📸 Visual: ${imagePrompt}`);
      } else if (platform === 'tiktok' && content.suggested_video_prompt) {
        const videoPrompt =
          content.suggested_video_prompt.length > 70
            ? content.suggested_video_prompt.substring(0, 70) + '...'
            : content.suggested_video_prompt;
        console.log(`   🎬 Audiovisual: ${videoPrompt}`);
      }

      // Mostrar algunas etiquetas
      const hashtags = (content.hashtags || []).slice(0, 4);
      if (hashtags.length > 0) {
        console.log(`   🏷️  Etiquetas: ${hashtags.join(', ')}`);
      }
    }
  }
}

/**
 * Valida campos específicos por plataforma
 * @param {Object} results - Resultados de la transformación
 */
function validateSpecificFields(results) {
  console.log('\n🔍 VERIFICACIÓN DE CAMPOS ESPECÍFICOS:');

  const verifications = [];

  for (const [platform, content] of Object.entries(results)) {
    if (!platform.startsWith('_')) {
      if (platform === 'instagram') {
        if (content.suggested_image_prompt) {
          verifications.push('✅ Instagram: suggested_image_prompt incluido');
        } else {
          verifications.push('❌ Instagram: falta suggested_image_prompt');
        }
      } else if (platform === 'tiktok') {
        if (content.suggested_video_prompt) {
          verifications.push('✅ TikTok: suggested_video_prompt incluido');
        } else {
          verifications.push('❌ TikTok: falta suggested_video_prompt');
        }
      } else if (['facebook', 'linkedin', 'whatsapp'].includes(platform)) {
        // Estas plataformas NO deben tener campos de medios
        const hasMedia = content.suggested_image_prompt || content.suggested_video_prompt;
        if (!hasMedia) {
          verifications.push(
            `✅ ${platform.charAt(0).toUpperCase() + platform.slice(1)}: sin campos multimedia (correcto)`
          );
        } else {
          verifications.push(
            `❌ ${platform.charAt(0).toUpperCase() + platform.slice(1)}: tiene campos multimedia no permitidos`
          );
        }
      }
    }
  }

  verifications.forEach((verification) => {
    console.log(`  ${verification}`);
  });
}

/**
 * Analiza contenido específico según el tipo de caso
 * @param {string} caseName - Nombre del caso
 * @param {Object} results - Resultados de la transformación
 */
function analyzeContentByType(caseName, results) {
  const elementsByCase = {
    empresarial: ['hito', 'usuarios', 'desarrollo', 'red', 'propósito'],
    lanzamiento: [
      'innovatepro',
      'ml',
      'machine learning',
      'tiendas digitales',
      'evaluación',
      '45 días',
    ],
    actividad: [
      'digitalnext',
      'congreso',
      'abril',
      '22-24',
      'registro',
      'anticipado',
      'descuento',
    ],
  };

  const elements = elementsByCase[caseName] || [];

  if (elements.length > 0) {
    console.log('\n🔍 ANÁLISIS DE MATERIAL:');
    console.log('✅ Elementos clave detectados por plataforma:');

    for (const [platform, content] of Object.entries(results)) {
      if (!platform.startsWith('_')) {
        const text = (content.text || '').toLowerCase();
        const foundElements = elements.filter((element) => text.includes(element));

        if (foundElements.length > 0) {
          console.log(`   ${platform.charAt(0).toUpperCase() + platform.slice(1)}: ${foundElements.join(', ')}`);
        }
      }
    }
  }
}

/**
 * Ejecuta un caso específico de validación
 * @param {string} caseName - Nombre del caso
 * @returns {Promise<Object|null>} Resultados o null si falla
 */
async function executeCase(caseName) {
  if (!(caseName in VALIDATION_CASES)) {
    console.log(`❌ Caso '${caseName}' no existe`);
    return null;
  }

  const testCase = VALIDATION_CASES[caseName];

  console.log(`\n🚀 EJECUTANDO VALIDACIÓN: ${caseName.toUpperCase()}`);
  console.log('-'.repeat(50));

  try {
    // Procesar directamente con los datos del caso
    const results = await processContent(testCase);

    if (results) {
      console.log('✅ Validación completada exitosamente');

      // Mostrar análisis completo
      showCaseSummary(caseName, results);
      validateSpecificFields(results);
      analyzeContentByType(caseName, results);

      // Guardar resultados
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `validacion_${caseName}_${timestamp}.json`;

      await fs.writeFile(filename, JSON.stringify(results, null, 2), 'utf-8');

      console.log(`\n💾 Resultados guardados en: ${filename}`);
      return results;
    } else {
      console.log(`❌ Error procesando validación ${caseName}`);
      return null;
    }
  } catch (error) {
    console.log(`❌ Error ejecutando ${caseName}: ${error.message}`);
    return null;
  }
}

describe('LLM Content Transformer Tests', () => {
  // Verificar que existe OPENAI_API_KEY
  beforeAll(() => {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY no configurada');
    }
  });

  test('Caso Empresarial - Validación completa', async () => {
    const results = await executeCase('empresarial');
    
    expect(results).not.toBeNull();
    expect(typeof results).toBe('object');
    
    // Verificar que todas las plataformas están presentes
    const expectedPlatforms = ['facebook', 'instagram', 'linkedin', 'tiktok', 'whatsapp'];
    expectedPlatforms.forEach((platform) => {
      expect(results).toHaveProperty(platform);
      expect(results[platform]).toHaveProperty('text');
      expect(results[platform]).toHaveProperty('hashtags');
      expect(results[platform]).toHaveProperty('character_count');
      expect(results[platform]).toHaveProperty('tone');
    });

    // Verificar campos específicos de Instagram
    expect(results.instagram).toHaveProperty('suggested_image_prompt');
    
    // Verificar campos específicos de TikTok
    expect(results.tiktok).toHaveProperty('suggested_video_prompt');
    
    // Verificar que otras plataformas NO tienen campos multimedia
    ['facebook', 'linkedin', 'whatsapp'].forEach((platform) => {
      expect(results[platform]).not.toHaveProperty('suggested_image_prompt');
      expect(results[platform]).not.toHaveProperty('suggested_video_prompt');
    });
  }, 30000);

  test('Caso Lanzamiento - Validación completa', async () => {
    const results = await executeCase('lanzamiento');
    
    expect(results).not.toBeNull();
    expect(typeof results).toBe('object');
    
    // Verificar estructura básica
    const expectedPlatforms = ['facebook', 'instagram', 'linkedin', 'tiktok', 'whatsapp'];
    expectedPlatforms.forEach((platform) => {
      expect(results).toHaveProperty(platform);
      expect(results[platform]).toHaveProperty('text');
      expect(Array.isArray(results[platform].hashtags)).toBe(true);
      expect(typeof results[platform].character_count).toBe('number');
    });
  }, 30000);

  test('Caso Actividad - Validación completa', async () => {
    const results = await executeCase('actividad');
    
    expect(results).not.toBeNull();
    expect(typeof results).toBe('object');
    
    // Verificar que el contenido menciona elementos clave del congreso
    const linkedinText = results.linkedin.text.toLowerCase();
    expect(
      linkedinText.includes('digitalnext') || 
      linkedinText.includes('congreso') || 
      linkedinText.includes('abril')
    ).toBe(true);
  }, 30000);

  test('Validación de límites de caracteres', async () => {
    const results = await executeCase('empresarial');
    
    expect(results).not.toBeNull();
    
    // Verificar límites por plataforma
    const limits = {
      facebook: 63206,
      instagram: 2200,
      linkedin: 3000,
      tiktok: 4000,
      whatsapp: 4000,
    };

    Object.entries(limits).forEach(([platform, limit]) => {
      if (results[platform]) {
        expect(results[platform].character_count).toBeLessThanOrEqual(limit);
      }
    });
  }, 30000);
});

describe('Ejecutar todos los casos', () => {
  test('Ejecutar todas las validaciones disponibles', async () => {
    console.log('🎯 EJECUTANDO TODAS LAS VALIDACIONES');
    console.log('='.repeat(60));

    const globalResults = {};
    let successfulValidations = 0;
    let failedValidations = 0;

    for (const caseName of Object.keys(VALIDATION_CASES)) {
      const result = await executeCase(caseName);

      if (result) {
        globalResults[caseName] = result;
        successfulValidations++;
      } else {
        failedValidations++;
      }

      console.log('\n' + '='.repeat(60));
    }

    // Resumen final
    console.log('\n📈 RESUMEN FINAL DE VALIDACIONES:');
    console.log(`  ✅ Validaciones exitosas: ${successfulValidations}`);
    console.log(`  ❌ Validaciones fallidas: ${failedValidations}`);
    console.log(`  📊 Total ejecutadas: ${successfulValidations + failedValidations}`);

    if (Object.keys(globalResults).length > 0) {
      // Guardar resultados consolidados
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `validacion_completa_${timestamp}.json`;

      await fs.writeFile(filename, JSON.stringify(globalResults, null, 2), 'utf-8');

      console.log(`\n💾 Resultados consolidados guardados en: ${filename}`);
    }

    // Verificar que al menos la mayoría de las validaciones fueron exitosas
    expect(successfulValidations).toBeGreaterThanOrEqual(2);
    expect(failedValidations).toBeLessThanOrEqual(1);
  }, 120000); // 2 minutos de timeout para todas las validaciones
});