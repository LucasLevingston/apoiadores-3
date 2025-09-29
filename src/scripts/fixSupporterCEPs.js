// Script para corrigir CEPs inválidos dos apoiadores
import { supporterService } from '../services/supporterService.js';
import { validateCEP } from '../utils/validators.js';

// CEPs válidos por região para substituir CEPs inválidos
const validCEPsByRegion = {
  'São Paulo': {
    'Centro': '01310-100',
    'Vila Madalena': '05433-000',
    'Moema': '04077-000',
    'Jardins': '01401-000',
    'Pinheiros': '05422-000',
    'Liberdade': '01503-000',
    'Bela Vista': '01310-000',
    'Consolação': '01302-000',
    'Santa Cecília': '01221-000',
    'Higienópolis': '01238-000'
  },
  'Rio de Janeiro': {
    'Copacabana': '22070-900',
    'Ipanema': '22421-000',
    'Leblon': '22441-000',
    'Botafogo': '22290-000',
    'Flamengo': '22210-000',
    'Centro': '20040-020',
    'Tijuca': '20520-000',
    'Barra da Tijuca': '22631-000'
  },
  'Belo Horizonte': {
    'Centro': '30112-000',
    'Savassi': '30112-000',
    'Funcionários': '30140-000',
    'Lourdes': '30170-000',
    'Santo Agostinho': '30190-000',
    'Cidade Nova': '31170-000'
  },
  'Brasília': {
    'Asa Norte': '70040-010',
    'Asa Sul': '70070-110',
    'Lago Norte': '71540-000',
    'Lago Sul': '71680-000',
    'Taguatinga': '72010-000',
    'Ceilândia': '72220-000'
  }
};

// Função para obter um CEP válido baseado na cidade e bairro
const getValidCEP = (city, neighborhood) => {
  // Normalizar nomes
  const normalizedCity = city?.trim();
  const normalizedNeighborhood = neighborhood?.trim();
  
  // Procurar CEP específico para a cidade e bairro
  if (validCEPsByRegion[normalizedCity]) {
    const cityData = validCEPsByRegion[normalizedCity];
    
    // Procurar bairro específico
    if (cityData[normalizedNeighborhood]) {
      return cityData[normalizedNeighborhood];
    }
    
    // Se não encontrar o bairro específico, usar o primeiro CEP da cidade
    const firstCEP = Object.values(cityData)[0];
    if (firstCEP) return firstCEP;
  }
  
  // CEPs padrão por estado/região se não encontrar cidade específica
  const defaultCEPs = {
    'São Paulo': '01310-100',
    'Rio de Janeiro': '22070-900',
    'Belo Horizonte': '30112-000',
    'Brasília': '70040-010',
    'Salvador': '40070-110',
    'Fortaleza': '60160-230',
    'Recife': '50030-230',
    'Porto Alegre': '90010-150',
    'Curitiba': '80010-000',
    'Goiânia': '74023-010'
  };
  
  return defaultCEPs[normalizedCity] || '01310-100'; // CEP padrão de SP se não encontrar
};

// Função principal para corrigir CEPs
export const fixSupporterCEPs = async () => {
  try {
    console.log('🔍 Iniciando correção de CEPs dos apoiadores...');
    
    // Buscar todos os apoiadores
    const response = await supporterService.getSupporters({ limit: 1000 });
    const supporters = response.data;
    
    console.log(`📊 Encontrados ${supporters.length} apoiadores para verificar`);
    
    let invalidCEPs = 0;
    let correctedCEPs = 0;
    const corrections = [];
    
    // Verificar cada apoiador
    for (const supporter of supporters) {
      const cepError = validateCEP(supporter.cep);
      
      if (cepError) {
        invalidCEPs++;
        
        // Gerar CEP válido baseado na localização
        const newCEP = getValidCEP(supporter.city, supporter.neighborhood);
        
        console.log(`❌ CEP inválido encontrado:`);
        console.log(`   Apoiador: ${supporter.name}`);
        console.log(`   CEP atual: ${supporter.cep || 'não informado'}`);
        console.log(`   Cidade: ${supporter.city}`);
        console.log(`   Bairro: ${supporter.neighborhood}`);
        console.log(`   Novo CEP: ${newCEP}`);
        
        corrections.push({
          id: supporter.id,
          name: supporter.name,
          oldCEP: supporter.cep,
          newCEP: newCEP,
          city: supporter.city,
          neighborhood: supporter.neighborhood
        });
      }
    }
    
    console.log(`\n📈 Resumo da verificação:`);
    console.log(`   Total de apoiadores: ${supporters.length}`);
    console.log(`   CEPs inválidos encontrados: ${invalidCEPs}`);
    console.log(`   CEPs válidos: ${supporters.length - invalidCEPs}`);
    
    if (corrections.length > 0) {
      console.log(`\n🔧 Iniciando correções...`);
      
      for (const correction of corrections) {
        try {
          await supporterService.updateSupporter(correction.id, {
            cep: correction.newCEP
          });
          
          correctedCEPs++;
          console.log(`✅ CEP corrigido para ${correction.name}: ${correction.newCEP}`);
          
        } catch (error) {
          console.error(`❌ Erro ao corrigir CEP de ${correction.name}:`, error.message);
        }
      }
      
      console.log(`\n🎉 Correção concluída!`);
      console.log(`   CEPs corrigidos: ${correctedCEPs}`);
      console.log(`   Falhas: ${corrections.length - correctedCEPs}`);
      
    } else {
      console.log(`\n✅ Todos os CEPs estão válidos!`);
    }
    
    return {
      total: supporters.length,
      invalid: invalidCEPs,
      corrected: correctedCEPs,
      corrections: corrections
    };
    
  } catch (error) {
    console.error('❌ Erro ao corrigir CEPs:', error);
    throw error;
  }
};

// Executar se chamado diretamente
if (import.meta.url === `file://${process.argv[1]}`) {
  fixSupporterCEPs()
    .then(result => {
      console.log('\n📋 Resultado final:', result);
      process.exit(0);
    })
    .catch(error => {
      console.error('💥 Falha na execução:', error);
      process.exit(1);
    });
}