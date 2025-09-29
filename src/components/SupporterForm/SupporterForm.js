import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Grid,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  Alert,
  CircularProgress,
  IconButton,
  InputAdornment,
  Typography,
  Divider
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ptBR } from 'date-fns/locale';
import {
  Save as SaveIcon,
  Cancel as CancelIcon,
  Search as SearchIcon,
  Person as PersonIcon,
  LocationOn as LocationIcon,
  Phone as PhoneIcon,
  Email as EmailIcon
} from '@mui/icons-material';
import { 
  validateCPF, 
  validateEmail, 
  validatePhone, 
  validateCEP,
  formatCPF,
  formatPhone,
  formatCEP,
  calculateAge,
  capitalizeName,
  removeAccents
} from '../../utils/validators';
import { searchCEP } from '../../services/cepService';
import { supporterService, hierarchicalRolesList } from '../../services/supporterService';
import { useAuthStore } from '../../stores/authStore';

const SupporterForm = ({ 
  supporter = null, 
  onSave, 
  onCancel, 
  loading = false 
}) => {
  const { user } = useAuthStore();
  const [formData, setFormData] = useState({
    name: '',
    cpf: '',
    email: '',
    phone: '',
    birthDate: null,
    gender: '',
    cep: '',
    address: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    profession: '',
    hierarchicalRole: 'Apoiador',
    subordinateOf: supporter ? null : (user?.id || null),
    notes: '',
    status: 'active'
  });

  const [errors, setErrors] = useState({});
  const [cepLoading, setCepLoading] = useState(false);
  const [addressFilled, setAddressFilled] = useState(false);
  const [possibleSuperiors, setPossibleSuperiors] = useState([]);
  const [superiorsLoading, setSuperiorsLoading] = useState(false);
  const [previousCep, setPreviousCep] = useState('');
  const [cepError, setCepError] = useState('');
  const [cepInputRef, setCepInputRef] = useState(null);

  // Opções para os selects

  const statusOptions = [
    { value: 'active', label: 'Ativo' },
    { value: 'inactive', label: 'Inativo' },
    { value: 'pending', label: 'Pendente' }
  ];

  const genderOptions = [
    { value: 'Homem', label: 'Homem' },
    { value: 'Mulher', label: 'Mulher' }
  ];

  // Carregar dados do apoiador para edição
  useEffect(() => {
    if (supporter) {
      setFormData({
        ...supporter,
        birthDate: supporter.birthDate ? new Date(supporter.birthDate) : null
      });
      setAddressFilled(!!supporter.address);
    }
  }, [supporter]);

  // Carregar possíveis subordinadores
  useEffect(() => {
    const loadPossibleSuperiors = async () => {
      setSuperiorsLoading(true);
      try {
        const superiors = await supporterService.getPossibleSuperiors(supporter?.id);
        setPossibleSuperiors(superiors);
      } catch (error) {
        console.error('Erro ao carregar possíveis subordinadores:', error);
      } finally {
        setSuperiorsLoading(false);
      }
    };

    loadPossibleSuperiors();
  }, [supporter?.id]);

  // Validação em tempo real
  const validateField = (name, value) => {
    const newErrors = { ...errors };

    switch (name) {
      case 'name':
        if (!value.trim()) {
          newErrors.name = 'Nome é obrigatório';
        } else if (value.trim().length < 2) {
          newErrors.name = 'Nome deve ter pelo menos 2 caracteres';
        } else {
          delete newErrors.name;
        }
        break;

      case 'cpf':
        if (!value) {
          newErrors.cpf = 'CPF é obrigatório';
        } else if (!validateCPF(value)) {
          newErrors.cpf = 'CPF inválido';
        } else {
          delete newErrors.cpf;
        }
        break;

      case 'email':
        if (value && !validateEmail(value)) {
          newErrors.email = 'E-mail inválido';
        } else {
          delete newErrors.email;
        }
        break;

      case 'phone':
        if (!value) {
          newErrors.phone = 'Telefone é obrigatório';
        } else if (!validatePhone(value)) {
          newErrors.phone = 'Telefone inválido';
        } else {
          delete newErrors.phone;
        }
        break;

      case 'birthDate':
        if (!value) {
          newErrors.birthDate = 'Data de nascimento é obrigatória';
        } else {
          const age = calculateAge(value);
          if (age < 16) {
            newErrors.birthDate = 'Idade mínima é 16 anos';
          } else if (age > 120) {
            newErrors.birthDate = 'Data de nascimento inválida';
          } else {
            delete newErrors.birthDate;
          }
        }
        break;

      case 'gender':
        if (!value) {
          newErrors.gender = 'Gênero é obrigatório';
        } else {
          delete newErrors.gender;
        }
        break;

      case 'cep':
        const cepError = validateCEP(value);
        if (cepError) {
          newErrors.cep = cepError;
        } else {
          delete newErrors.cep;
        }
        break;

      case 'address':
        if (!value.trim()) {
          newErrors.address = 'Endereço é obrigatório';
        } else {
          delete newErrors.address;
        }
        break;

      case 'number':
        if (!value.trim()) {
          newErrors.number = 'Número é obrigatório';
        } else {
          delete newErrors.number;
        }
        break;

      case 'neighborhood':
        if (!value.trim()) {
          newErrors.neighborhood = 'Bairro é obrigatório';
        } else {
          delete newErrors.neighborhood;
        }
        break;

      case 'city':
        if (!value.trim()) {
          newErrors.city = 'Cidade é obrigatória';
        } else {
          delete newErrors.city;
        }
        break;

      case 'state':
        if (!value.trim()) {
          newErrors.state = 'Estado é obrigatório';
        } else {
          delete newErrors.state;
        }
        break;

      case 'hierarchicalRole':
        if (!value) {
          newErrors.hierarchicalRole = 'Função hierárquica é obrigatória';
        } else {
          delete newErrors.hierarchicalRole;
        }
        break;

      case 'subordinateOf':
        // Validação opcional - subordinateOf pode ser null
        if (value && !possibleSuperiors.find(s => s.id === value)) {
          newErrors.subordinateOf = 'Subordinador selecionado não é válido';
        } else {
          delete newErrors.subordinateOf;
        }
        break;

      default:
        break;
    }

    setErrors(newErrors);
  };

  // Função específica para lidar com mudanças no CEP
  const handleCEPChange = (e) => {
    const value = e.target.value;
    const cursorPosition = e.target.selectionStart;
    const previousValue = formData.cep;
    
    // Aplicar formatação
    const processedValue = formatCEP(value);
    
    // Calcular nova posição do cursor
    let newCursorPosition = cursorPosition;
    
    // Se um hífen foi adicionado, ajustar posição do cursor
    if (processedValue.length > previousValue.length && processedValue.includes('-')) {
      const hyphensInPrevious = (previousValue.match(/-/g) || []).length;
      const hyphensInCurrent = (processedValue.match(/-/g) || []).length;
      
      if (hyphensInCurrent > hyphensInPrevious) {
        // Se o cursor estava antes do hífen, mantê-lo na mesma posição
        if (cursorPosition <= 5) {
          newCursorPosition = cursorPosition;
        } else {
          newCursorPosition = cursorPosition + 1;
        }
      }
    }
    
    // Limpar campos de endereço ao iniciar digitação de novo CEP
    const currentCepClean = processedValue.replace(/\D/g, '');
    const previousCepClean = previousCep.replace(/\D/g, '');
    
    if (currentCepClean.length > 0 && currentCepClean !== previousCepClean) {
      // Limpar campos de endereço quando começar a digitar um novo CEP
      setAddressFilled(false);
      setPreviousCep(processedValue);
      
      // Limpar erros dos campos de endereço
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors.address;
        delete newErrors.neighborhood;
        delete newErrors.city;
        delete newErrors.state;
        return newErrors;
      });
      
      // Atualizar formData com campos de endereço limpos
      setFormData(prev => ({
        ...prev,
        cep: processedValue,
        address: '',
        neighborhood: '',
        city: '',
        state: ''
      }));
    } else {
      setPreviousCep(processedValue);
      setFormData(prev => ({
        ...prev,
        cep: processedValue
      }));
    }
    
    // Validar CEP
    validateField('cep', processedValue);
    
    // Buscar endereço automaticamente quando CEP estiver completo
    if (currentCepClean.length === 8) {
      setTimeout(() => handleCEPSearch(processedValue), 100);
    }
    
    // Restaurar posição do cursor após a próxima renderização
    setTimeout(() => {
      if (cepInputRef && cepInputRef.setSelectionRange) {
        cepInputRef.setSelectionRange(newCursorPosition, newCursorPosition);
      }
    }, 0);
  };

  // Manipular mudanças nos campos
  const handleChange = (name, value) => {
    let processedValue = value;

    // Formatação automática
    switch (name) {
      case 'name':
        processedValue = capitalizeName(value);
        break;
      case 'cpf':
        processedValue = formatCPF(value);
        break;
      case 'phone':
        processedValue = formatPhone(value);
        break;

      default:
        break;
    }

    setFormData(prev => ({
      ...prev,
      [name]: processedValue
    }));

    validateField(name, processedValue);
  };

  // Buscar endereço por CEP
  const handleCEPSearch = async (cep) => {
    const cepValidationError = validateCEP(cep);
    if (cepValidationError) return;

    setCepLoading(true);
    setCepError(''); // Limpar erro anterior
    
    try {
      const addressData = await searchCEP(cep);
      if (addressData && !addressData.erro) {
        setFormData(prev => ({
          ...prev,
          address: addressData.logradouro || '',
          neighborhood: addressData.bairro || '',
          city: addressData.localidade || '',
          state: addressData.uf || ''
        }));
        setAddressFilled(true);
        
        // Limpar erro do CEP se busca foi bem-sucedida
        setErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors.cep;
          return newErrors;
        });
        
        // Validar campos preenchidos automaticamente
        ['address', 'neighborhood', 'city', 'state'].forEach(field => {
          validateField(field, addressData[field === 'city' ? 'localidade' : 
                                          field === 'state' ? 'uf' : 
                                          field === 'address' ? 'logradouro' : 
                                          field === 'neighborhood' ? 'bairro' : ''] || '');
        });
      } else if (addressData && addressData.erro) {
        // CEP não encontrado na base dos Correios
        setCepError('CEP não encontrado. Verifique o número digitado ou preencha o endereço manualmente.');
        setErrors(prev => ({
          ...prev,
          cep: 'CEP não encontrado. Verifique o número digitado ou preencha o endereço manualmente.'
        }));
      }
    } catch (error) {
      console.error('Erro ao buscar CEP:', error);
      
      // Definir mensagem de erro específica
      let errorMessage = 'Erro ao buscar CEP';
      
      if (error.message.includes('Timeout')) {
        errorMessage = 'Timeout: A consulta demorou mais de 3 segundos. Tente novamente.';
      } else if (error.message.includes('CEP não encontrado')) {
        errorMessage = 'CEP não encontrado. Verifique o número digitado ou preencha o endereço manualmente.';
      } else if (error.message.includes('Erro de conexão')) {
        errorMessage = 'Erro de conexão. Verifique sua internet e tente novamente ou preencha manualmente.';
      } else if (error.message.includes('CEP deve ter 8 dígitos')) {
        errorMessage = 'CEP deve ter 8 dígitos.';
      }
      
      setCepError(errorMessage);
      
      // Adicionar erro ao campo CEP
      setErrors(prev => ({
        ...prev,
        cep: errorMessage
      }));
    } finally {
      setCepLoading(false);
    }
  };

  // Validar formulário completo
  const validateForm = () => {
    // Campos obrigatórios (exceto email, profissão, complemento e observações)
    const requiredFields = [
      'name', 'cpf', 'phone', 'birthDate', 'gender', 'cep', 
      'address', 'number', 'neighborhood', 'city', 'state', 'hierarchicalRole'
    ];

    const newErrors = {};
    
    requiredFields.forEach(field => {
      const value = formData[field];
      if (!value || (typeof value === 'string' && !value.trim())) {
        validateField(field, value);
      }
    });

    return Object.keys(errors).length === 0;
  };

  // Submeter formulário
  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    const submitData = {
      ...formData,
      name: formData.name.trim(),
      cpf: formData.cpf.replace(/\D/g, ''),
      phone: formData.phone.replace(/\D/g, ''),
      cep: formData.cep.replace(/\D/g, ''),
      birthDate: formData.birthDate ? formData.birthDate.toISOString() : null,
      age: formData.birthDate ? calculateAge(formData.birthDate) : null,
      searchTerms: removeAccents(formData.name.toLowerCase())
    };

    onSave(submitData);
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ptBR}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <CardHeader
          title={
            <Box display="flex" alignItems="center" gap={1}>
              <PersonIcon />
              <Typography variant="h6">
                {supporter ? 'Editar Apoiador' : 'Novo Apoiador'}
              </Typography>
            </Box>
          }
          sx={{ flexShrink: 0 }}
        />
        <CardContent sx={{ flex: 1, overflow: 'auto', pb: 1 }}>
          <Box component="form" onSubmit={handleSubmit} sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* Dados Pessoais */}
            <Typography variant="h6" gutterBottom sx={{ mt: 2, mb: 2 }}>
              <PersonIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
              Dados Pessoais
            </Typography>
            
            <Grid container spacing={3}>
              <Grid item xs={12} md={8}>
                <TextField
                  fullWidth
                  label="Nome Completo"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  error={!!errors.name}
                  helperText={errors.name}
                  required
                />
              </Grid>
              
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="CPF"
                  value={formData.cpf}
                  onChange={(e) => handleChange('cpf', e.target.value)}
                  error={!!errors.cpf}
                  helperText={errors.cpf}
                  inputProps={{ maxLength: 14 }}
                  required
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="E-mail"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  error={!!errors.email}
                  helperText={errors.email}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <EmailIcon />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Telefone"
                  value={formData.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  error={!!errors.phone}
                  helperText={errors.phone}
                  inputProps={{ maxLength: 15 }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <PhoneIcon />
                      </InputAdornment>
                    ),
                  }}
                  required
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <DatePicker
                  label="Data de Nascimento"
                  value={formData.birthDate}
                  onChange={(date) => handleChange('birthDate', date)}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      fullWidth
                      error={!!errors.birthDate}
                      helperText={errors.birthDate}
                      required
                    />
                  )}
                  maxDate={new Date()}
                  minDate={new Date('1900-01-01')}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControl fullWidth error={!!errors.gender} required>
                  <InputLabel>Gênero</InputLabel>
                  <Select
                    value={formData.gender}
                    onChange={(e) => handleChange('gender', e.target.value)}
                    label="Gênero"
                  >
                    {genderOptions.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </Select>
                  {errors.gender && <FormHelperText>{errors.gender}</FormHelperText>}
                </FormControl>
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Profissão"
                  value={formData.profession}
                  onChange={(e) => handleChange('profession', e.target.value)}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControl fullWidth error={!!errors.hierarchicalRole} required>
                  <InputLabel>Função Hierárquica</InputLabel>
                  <Select
                    value={formData.hierarchicalRole}
                    onChange={(e) => handleChange('hierarchicalRole', e.target.value)}
                    label="Função Hierárquica"
                  >
                    {hierarchicalRolesList.map((role) => (
                      <MenuItem key={role.name} value={role.name}>
                        {role.name}
                      </MenuItem>
                    ))}
                  </Select>
                  {errors.hierarchicalRole && (
                    <FormHelperText>{errors.hierarchicalRole}</FormHelperText>
                  )}
                </FormControl>
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControl fullWidth error={!!errors.subordinateOf}>
                  <InputLabel>Subordinado a</InputLabel>
                  <Select
                    value={formData.subordinateOf || ''}
                    onChange={(e) => handleChange('subordinateOf', e.target.value || null)}
                    label="Subordinado a"
                    disabled={superiorsLoading}
                  >
                    <MenuItem value="">
                      <em>Nenhum (Independente)</em>
                    </MenuItem>
                    {possibleSuperiors.map((superior) => (
                      <MenuItem key={superior.id} value={superior.id}>
                        {superior.name} - {superior.hierarchicalRole}
                      </MenuItem>
                    ))}
                  </Select>
                  {errors.subordinateOf && (
                    <FormHelperText>{errors.subordinateOf}</FormHelperText>
                  )}
                  {superiorsLoading && (
                    <FormHelperText>Carregando subordinadores...</FormHelperText>
                  )}
                </FormControl>
              </Grid>
            </Grid>

            <Divider sx={{ my: 3 }} />

            {/* Endereço */}
            <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
              <LocationIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
              Endereço
            </Typography>

            <Grid container spacing={3}>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="CEP"
                  name="cep"
                  value={formData.cep}
                  onChange={handleCEPChange}
                  onBlur={() => handleCEPSearch(formData.cep)}
                  error={!!errors.cep || !!cepError}
                  helperText={errors.cep || cepError}
                  inputProps={{ 
                    maxLength: 9,
                    ref: (ref) => setCepInputRef(ref)
                  }}
                  InputProps={{
                    endAdornment: cepLoading && (
                      <InputAdornment position="end">
                        <CircularProgress size={20} />
                      </InputAdornment>
                    ),
                  }}
                  required
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Endereço"
                  value={formData.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  error={!!errors.address}
                  helperText={errors.address}
                  required
                />
              </Grid>

              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  label="Número"
                  value={formData.number}
                  onChange={(e) => handleChange('number', e.target.value)}
                  error={!!errors.number}
                  helperText={errors.number}
                  required
                />
              </Grid>

              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Complemento"
                  value={formData.complement}
                  onChange={(e) => handleChange('complement', e.target.value)}
                />
              </Grid>

              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Bairro"
                  value={formData.neighborhood}
                  onChange={(e) => handleChange('neighborhood', e.target.value)}
                  error={!!errors.neighborhood}
                  helperText={errors.neighborhood}
                  required
                />
              </Grid>

              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label="Cidade"
                  value={formData.city}
                  onChange={(e) => handleChange('city', e.target.value)}
                  error={!!errors.city}
                  helperText={errors.city}
                  required
                />
              </Grid>

              <Grid item xs={12} md={1}>
                <TextField
                  fullWidth
                  label="UF"
                  value={formData.state}
                  onChange={(e) => handleChange('state', e.target.value.toUpperCase())}
                  error={!!errors.state}
                  helperText={errors.state}
                  inputProps={{ maxLength: 2 }}
                  required
                />
              </Grid>
            </Grid>

            <Divider sx={{ my: 3 }} />

            {/* Status e Observações */}
            <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
              Status e Observações
            </Typography>

            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={formData.status}
                    onChange={(e) => handleChange('status', e.target.value)}
                    label="Status"
                  >
                    {statusOptions.map((option) => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Observações"
                  multiline
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => handleChange('notes', e.target.value)}
                  placeholder="Informações adicionais sobre o apoiador..."
                />
              </Grid>
            </Grid>

            {/* Área de conteúdo flexível */}
            <Box sx={{ flex: 1 }} />
            
            {/* Botões de Ação - Sempre visíveis */}
            <Box sx={{ 
              mt: 4, 
              pt: 2,
              display: 'flex', 
              gap: 2, 
              justifyContent: 'flex-end',
              flexShrink: 0,
              borderTop: '1px solid',
              borderColor: 'divider',
              backgroundColor: 'background.paper',
              position: 'sticky',
              bottom: 0,
              zIndex: 1
            }}>
              <Button
                variant="outlined"
                onClick={onCancel}
                startIcon={<CancelIcon />}
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="contained"
                startIcon={<SaveIcon />}
                disabled={loading}
              >
                {loading ? (
                  <CircularProgress size={20} />
                ) : (
                  supporter ? 'Atualizar' : 'Salvar'
                )}
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Box>
    </LocalizationProvider>
  );
};

export default SupporterForm;