// Serviço para busca de CEP
const CEP_API_URL = 'https://viacep.com.br/ws';

export const searchAddressByCEP = async (cep) => {
  try {
    // Remove caracteres não numéricos
    const cleanCEP = cep.replace(/\D/g, '');
    
    // Verifica se o CEP tem 8 dígitos
    if (cleanCEP.length !== 8) {
      throw new Error('CEP deve ter 8 dígitos');
    }
    
    // Faz a requisição para a API ViaCEP com timeout de 3 segundos
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    
    const response = await fetch(`${CEP_API_URL}/${cleanCEP}/json/`, {
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error('Erro ao buscar CEP');
    }
    
    const data = await response.json();
    
    // Verifica se o CEP foi encontrado
    if (data.erro) {
      throw new Error('CEP não encontrado');
    }
    
    return {
      cep: data.cep,
      logradouro: data.logradouro,
      complemento: data.complemento,
      bairro: data.bairro,
      localidade: data.localidade,
      uf: data.uf,
      ibge: data.ibge,
      gia: data.gia,
      ddd: data.ddd,
      siafi: data.siafi
    };
    
  } catch (error) {
    console.error('Erro ao buscar CEP:', error);
    
    if (error.name === 'AbortError') {
      throw new Error('Timeout: A consulta de CEP demorou mais de 3 segundos');
    }
    
    if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
      throw new Error('Erro de conexão: Verifique sua internet e tente novamente');
    }
    
    throw error;
  }
};

// Buscar múltiplos CEPs
export const searchMultipleCEPs = async (ceps) => {
  try {
    const promises = ceps.map(cep => searchAddressByCEP(cep));
    const results = await Promise.allSettled(promises);
    
    return results.map((result, index) => ({
      cep: ceps[index],
      success: result.status === 'fulfilled',
      data: result.status === 'fulfilled' ? result.value : null,
      error: result.status === 'rejected' ? result.reason.message : null
    }));
    
  } catch (error) {
    console.error('Erro ao buscar múltiplos CEPs:', error);
    throw error;
  }
};

// Buscar CEPs por cidade e UF
export const searchCEPsByCity = async (uf, city, street = '') => {
  try {
    // Valida parâmetros
    if (!uf || uf.length !== 2) {
      throw new Error('UF deve ter 2 caracteres');
    }
    
    if (!city || city.length < 3) {
      throw new Error('Cidade deve ter pelo menos 3 caracteres');
    }
    
    let url = `${CEP_API_URL}/${uf}/${encodeURIComponent(city)}`;
    
    if (street) {
      url += `/${encodeURIComponent(street)}`;
    }
    
    url += '/json/';
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error('Erro ao buscar CEPs');
    }
    
    const data = await response.json();
    
    // Verifica se encontrou resultados
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Nenhum CEP encontrado');
    }
    
    return data.map(item => ({
      cep: item.cep,
      logradouro: item.logradouro,
      complemento: item.complemento,
      bairro: item.bairro,
      localidade: item.localidade,
      uf: item.uf,
      ibge: item.ibge,
      gia: item.gia,
      ddd: item.ddd,
      siafi: item.siafi
    }));
    
  } catch (error) {
    console.error('Erro ao buscar CEPs por cidade:', error);
    throw error;
  }
};

// Validar CEP
export const validateCEP = (cep) => {
  if (!cep) return 'CEP é obrigatório';
  
  const cleanCEP = cep.replace(/\D/g, '');
  
  if (cleanCEP.length !== 8) {
    return 'CEP deve ter 8 dígitos';
  }
  
  // Verifica se não é um CEP com todos os dígitos iguais (exceto 00000-000 que pode ser válido em alguns casos)
  if (/^(\d)\1{7}$/.test(cleanCEP) && cleanCEP !== '00000000') {
    return 'CEP inválido';
  }
  
  return null; // CEP válido
};

// Formatar CEP
export const formatCEP = (cep) => {
  if (!cep) return '';
  
  const cleanCEP = cep.replace(/\D/g, '');
  
  if (cleanCEP.length === 8) {
    return cleanCEP.replace(/(\d{5})(\d{3})/, '$1-$2');
  }
  
  return cep;
};

// Cache para CEPs já consultados
const cepCache = new Map();

// Buscar CEP com cache
export const searchAddressByCEPWithCache = async (cep) => {
  const cleanCEP = cep.replace(/\D/g, '');
  
  // Verifica se já está no cache
  if (cepCache.has(cleanCEP)) {
    return cepCache.get(cleanCEP);
  }
  
  try {
    const result = await searchAddressByCEP(cleanCEP);
    
    // Armazena no cache
    cepCache.set(cleanCEP, result);
    
    return result;
    
  } catch (error) {
    throw error;
  }
};

// Limpar cache
export const clearCEPCache = () => {
  cepCache.clear();
};

// Obter estatísticas do cache
export const getCEPCacheStats = () => {
  return {
    size: cepCache.size,
    keys: Array.from(cepCache.keys())
  };
};

// Alias para compatibilidade
export const searchCEP = searchAddressByCEP;

export default {
  searchAddressByCEP,
  searchAddressByCEPWithCache,
  searchMultipleCEPs,
  searchCEPsByCity,
  validateCEP,
  formatCEP,
  getCEPCacheStats,
  clearCEPCache,
  searchCEP
};