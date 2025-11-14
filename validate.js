import fs from 'fs/promises';
import { program } from 'commander';
import chalk from 'chalk';
import readline from 'readline';
import { processContent } from './services/llmAdapter.js';

// Casos de validación (equivalente a CASOS_VALIDACION en Python)
const VALIDATION_CASES = {
  empresarial: {
    encabezado: 'Nuestra organización supera los 15,000 usuarios registrados',
    material: 'Con inmensa satisfacción comunicamos que nuestra organización ha superado la significativa marca de 15,000 usuarios registrados activos. Este hito refleja no solo nuestro desarrollo continuo, sino también la credibilidad que nuestros miembros depositan en nuestras plataformas digitales. A lo largo de este período hemos trabajado constantemente para desarrollar herramientas vanguardistas que verdaderamente generen impacto. Valoramos a cada usuario que integra esta extraordinaria red y ratificamos nuestro propósito de continuar evolucionando constantemente para proporcionar la experiencia más satisfactoria.',
    target_platforms: ['facebook', 'instagram', 'linkedin', 'tiktok', 'whatsapp'],
  },
  lanzamiento: {
    encabezado: 'Debut de InnovatePro 3.0: Tu compañero digital avanzado',
    material: 'En este momento nos complace revelar InnovatePro 3.0, una pioneera plataforma digital que fusiona machine learning con experiencia de usuario excepcional. Las funcionalidades renovadas comprenden: procesamiento de lenguaje natural mejorado, algoritmos adaptativos individualizados, conectividad con más de 75 herramientas profesionales, y una arquitectura completamente reimaginada. InnovatePro 3.0 se adapta a tus patrones de trabajo y gustos para brindarte recomendaciones inteligentes que genuinamente optimizan tu eficiencia. Accesible inmediatamente en todas las tiendas digitales con un período de evaluación gratuito de 45 días.',
    target_platforms: ['facebook', 'instagram', 'linkedin', 'tiktok', 'whatsapp'],
  },
  actividad: {
    encabezado: 'Congreso DigitalNext 2025: La revolución digital comienza ahora',
    material: 'Te convocamos al evento más relevante del año en transformación digital: DigitalNext 2025. Participa junto a más de 3,500 especialistas, innovadores y directivos del sector los días 22-24 de abril en el Complejo Empresarial InnovaSpace. Durante tres jornadas intensivas analizaremos las tendencias emergentes en machine learning, criptomonedas, tecnología sostenible y el porvenir del trabajo remoto. Participarán ponentes globales de Amazon, Meta, SpaceX y empresas emergentes revolucionarias. Incluye talleres especializados, conexiones profesionales exclusivas y acceso a demostraciones de innovaciones disruptivas. Registro anticipado hasta el 15 de febrero con 50% de descuento.',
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

  console.log(chalk.blue(`\n📋 CASO: ${caseName.toUpperCase()}`));
  console.log(chalk.blue('='.repeat(60)));
  console.log(chalk.cyan(`📝 Encabezado: ${testCase.encabezado.substring(0, 50)}...`));
  console.log(chalk.blue('='.repeat(60)));

  // Resumen por plataforma digital
  console.log(chalk.yellow('\n📊 RESUMEN POR PLATAFORMA DIGITAL:'));
  
  for (const [platform, content] of Object.entries(results)) {
    if (!platform.startsWith('_')) {
      const charCount = content.character_count || 'N/A';
      const hashtagsCount = (content.hashtags || []).length;
      const tone = content.tone || 'N/A';

      console.log(chalk.green(`\n🔹 ${platform.toUpperCase()}:`));
      console.log(`   📏 ${charCount} caracteres | 🏷️  ${hashtagsCount} etiquetas | 🎭 ${tone}`);

      // Campos específicos por plataforma
      if (platform === 'instagram' && content.suggested_image_prompt) {
        const imagePrompt = content.suggested_image_prompt.length > 70
          ? content.suggested_image_prompt.substring(0, 70) + '...'
          : content.suggested_image_prompt;
        console.log(`   📸 Visual: ${imagePrompt}`);
      } else if (platform === 'tiktok' && content.suggested_video_prompt) {
        const videoPrompt = content.suggested_video_prompt.length > 70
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
  console.log(chalk.yellow('\n🔍 VERIFICACIÓN DE CAMPOS ESPECÍFICOS:'));

  const verifications = [];

  for (const [platform, content] of Object.entries(results)) {
    if (!platform.startsWith('_')) {
      if (platform === 'instagram') {
        if (content.suggested_image_prompt) {
          verifications.push(chalk.green('✅ Instagram: suggested_image_prompt incluido'));
        } else {
          verifications.push(chalk.red('❌ Instagram: falta suggested_image_prompt'));
        }
      } else if (platform === 'tiktok') {
        if (content.suggested_video_prompt) {
          verifications.push(chalk.green('✅ TikTok: suggested_video_prompt incluido'));
        } else {
          verifications.push(chalk.red('❌ TikTok: falta suggested_video_prompt'));
        }
      } else if (['facebook', 'linkedin', 'whatsapp'].includes(platform)) {
        // Estas plataformas NO deben tener campos de medios
        const hasMedia = content.suggested_image_prompt || content.suggested_video_prompt;
        if (!hasMedia) {
          verifications.push(
            chalk.green(`✅ ${platform.charAt(0).toUpperCase() + platform.slice(1)}: sin campos multimedia (correcto)`)
          );
        } else {
          verifications.push(
            chalk.red(`❌ ${platform.charAt(0).toUpperCase() + platform.slice(1)}: tiene campos multimedia no permitidos`)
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
    lanzamiento: ['innovatepro', 'ml', 'machine learning', 'tiendas digitales', 'evaluación', '45 días'],
    actividad: ['digitalnext', 'congreso', 'abril', '22-24', 'registro', 'anticipado', 'descuento'],
  };

  const elements = elementsByCase[caseName] || [];

  if (elements.length > 0) {
    console.log(chalk.yellow('\n🔍 ANÁLISIS DE MATERIAL:'));
    console.log(chalk.green('✅ Elementos clave detectados por plataforma:'));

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
    console.log(chalk.red(`❌ Caso '${caseName}' no existe`));
    return null;
  }

  const testCase = VALIDATION_CASES[caseName];

  console.log(chalk.cyan(`\n🚀 EJECUTANDO VALIDACIÓN: ${caseName.toUpperCase()}`));
  console.log(chalk.cyan('-'.repeat(50)));

  try {
    // Procesar directamente con los datos del caso
    const results = await processContent(testCase);

    if (results) {
      console.log(chalk.green('✅ Validación completada exitosamente'));

      // Mostrar análisis completo
      showCaseSummary(caseName, results);
      validateSpecificFields(results);
      analyzeContentByType(caseName, results);

      // Guardar resultados
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `validacion_${caseName}_${timestamp}.json`;

      await fs.writeFile(filename, JSON.stringify(results, null, 2), 'utf-8');

      console.log(chalk.green(`\n💾 Resultados guardados en: ${filename}`));
      return results;
    } else {
      console.log(chalk.red(`❌ Error procesando validación ${caseName}`));
      return null;
    }
  } catch (error) {
    console.log(chalk.red(`❌ Error ejecutando ${caseName}: ${error.message}`));
    return null;
  }
}

/**
 * Ejecuta todas las validaciones disponibles
 * @returns {Promise<Object>} Resultados globales
 */
async function executeAllCases() {
  console.log(chalk.cyan('🎯 EJECUTANDO TODAS LAS VALIDACIONES'));
  console.log(chalk.cyan('='.repeat(60)));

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

    console.log('\n' + chalk.cyan('='.repeat(60)));
  }

  // Resumen final
  console.log(chalk.yellow('\n📈 RESUMEN FINAL DE VALIDACIONES:'));
  console.log(chalk.green(`  ✅ Validaciones exitosas: ${successfulValidations}`));
  console.log(chalk.red(`  ❌ Validaciones fallidas: ${failedValidations}`));
  console.log(`  📊 Total ejecutadas: ${successfulValidations + failedValidations}`);

  if (Object.keys(globalResults).length > 0) {
    // Guardar resultados consolidados
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `validacion_completa_${timestamp}.json`;

    await fs.writeFile(filename, JSON.stringify(globalResults, null, 2), 'utf-8');

    console.log(chalk.green(`\n💾 Resultados consolidados guardados en: ${filename}`));
  }

  return globalResults;
}

/**
 * Muestra la lista de casos disponibles
 */
function showAvailableCases() {
  console.log(chalk.blue('\n📋 CASOS DE VALIDACIÓN DISPONIBLES:'));
  console.log(chalk.blue('-'.repeat(40)));

  Object.entries(VALIDATION_CASES).forEach(([caseId, testCase], i) => {
    console.log(chalk.cyan(`${i + 1}. ${caseId.toUpperCase()}`));
    console.log(`   📝 ${testCase.encabezado.substring(0, 50)}...`);
    console.log(`   🎯 Plataformas: ${testCase.target_platforms.length} canales`);
    console.log('');
  });
}

/**
 * Modo interactivo para seleccionar validaciones
 */
async function interactiveMode() {
  console.log(chalk.magenta('🎮 MODO INTERACTIVO - SELECCIÓN DE VALIDACIONES'));
  console.log(chalk.magenta('='.repeat(50)));

  showAvailableCases();

  console.log('Opciones:');
  console.log('  • Ingresa el ID del caso (ej: empresarial)');
  console.log('  • Ingresa \'all\' o \'todos\' para ejecutar todos');
  console.log('  • Ingresa \'q\' para salir');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const question = (prompt) =>
    new Promise((resolve) => {
      rl.question(prompt, resolve);
    });

  try {
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const selection = (await question('\n> ')).trim().toLowerCase();

      if (['q', 'quit', 'salir'].includes(selection)) {
        console.log(chalk.yellow('👋 Saliendo...'));
        return;
      }

      if (['all', 'todos', 'todo'].includes(selection)) {
        await executeAllCases();
        return;
      }

      if (selection in VALIDATION_CASES) {
        await executeCase(selection);
        return;
      }

      console.log(chalk.red(`❌ Opción '${selection}' no válida. Intenta de nuevo.`));
      console.log(chalk.yellow(`   Casos disponibles: ${Object.keys(VALIDATION_CASES).join(', ')}`));
    }
  } finally {
    rl.close();
  }
}

// Configurar commander
program
  .name('validate')
  .description('Sistema de Validación Unificado - Transformación Digital')
  .version('1.0.0');

program
  .option('-c, --caso <case>', 'Ejecutar validación específica', Object.keys(VALIDATION_CASES))
  .option('-a, --all', 'Ejecutar todas las validaciones')
  .option('-l, --list', 'Mostrar casos disponibles')
  .option('-i, --interactive', 'Modo interactivo');

/**
 * Función principal
 */
async function main() {
  // Verificar API key
  if (!process.env.OPENAI_API_KEY) {
    console.log(chalk.red('❌ OPENAI_API_KEY no configurada'));
    console.log(chalk.yellow('   Configura tu token API en el archivo .env'));
    process.exit(1);
  }

  console.log(chalk.cyan('🤖 SISTEMA DE VALIDACIÓN - TRANSFORMACIÓN DIGITAL'));
  console.log(chalk.cyan('   DigitalNext 2025 - Versión Avanzada'));
  console.log(chalk.cyan('='.repeat(60)));

  program.parse();
  const options = program.opts();

  try {
    if (options.list) {
      showAvailableCases();
    } else if (options.all) {
      await executeAllCases();
    } else if (options.caso) {
      await executeCase(options.caso);
    } else if (options.interactive) {
      await interactiveMode();
    } else {
      // Por defecto: modo interactivo
      await interactiveMode();
    }
  } catch (error) {
    console.error(chalk.red(`❌ Error: ${error.message}`));
    process.exit(1);
  }
}

// Manejar Ctrl+C gracefully
process.on('SIGINT', () => {
  console.log(chalk.yellow('\n\n👋 Operación cancelada por el usuario'));
  process.exit(0);
});

// Solo ejecutar main si este archivo es ejecutado directamente
if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  main();
}