import React, { useState, useEffect } from 'react';
import {
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Checkbox,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Divider,
  Chip,
  InputAdornment,
  IconButton,
  Card,
  CardContent,
  Paper,
  Stack
} from '@mui/material';
import {
  Person,
  Email,
  Phone,
  LocationOn,
  Search,
  Save,
  Cancel,
  WhatsApp,
  Work,
  Cake,
  Wc,
  Home,
  LocationCity,
  Notes,
  Tag,
  Add,
  Delete,
  ContactPhone,
  Badge,
  HowToVote,
  Settings
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ptBR } from 'date-fns/locale';

import { 
  validateCPF, 
  formatCPF, 
  validateEmail, 
  formatPhone, 
  validatePhone,
  calculateAge,
  capitalizeName 
} from '../../utils/validators';
import { searchAddressByCEP } from '../../services/cepService';

const SupporterForm = ({ 
  supporter = null, 
  onSave, 
  onCancel,
  loading = false 
}) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    whatsapp: '',
    cpf: '',
    birthDate: null,
    gender: '',
    profession: '',
    cep: '',
    address: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    zone: '',
    section: '',
    title: '',
    hasWhatsApp: true,
    acceptsContact: true,
    isActive: true,
    observations: '',
    tags: []
  });

  const [errors, setErrors] = useState({});
  const [addressLoading, setAddressLoading] = useState(false);
  const [newTag, setNewTag] = useState('');

  // Opções para selects
  const genderOptions = [
    { value: 'M', label: 'Masculino' },
    { value: 'F', label: 'Feminino' },
    { value: 'O', label: 'Outro' }
  ];



  // Inicializar formulário quando supporter mudar
  useEffect(() => {
    if (supporter) {
      setFormData({
        ...supporter,
        birthDate: supporter.birthDate ? new Date(supporter.birthDate) : null,
        tags: supporter.tags || []
      });
    } else {
      // Reset form for new supporter
      setFormData({
        name: '',
        email: '',
        phone: '',
        whatsapp: '',
        cpf: '',
        birthDate: null,
        gender: '',
        profession: '',
        cep: '',
        address: '',
        number: '',
        complement: '',
        neighborhood: '',
        city: '',
        state: '',
        zone: '',
        section: '',
        title: '',
        hasWhatsApp: true,
        acceptsContact: true,
        isActive: true,
        observations: '',
        tags: []
      });
    }
    setErrors({});
  }, [supporter]);

  // Validar formulário
  const validateForm = () => {
    const newErrors = {};

    // Validações obrigatórias
    if (!formData.name.trim()) {
      newErrors.name = 'Nome é obrigatório';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email é obrigatório';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Telefone é obrigatório';
    } else if (!validatePhone(formData.phone)) {
      newErrors.phone = 'Telefone inválido';
    }

    if (!formData.cpf.trim()) {
      newErrors.cpf = 'CPF é obrigatório';
    } else if (!validateCPF(formData.cpf)) {
      newErrors.cpf = 'CPF inválido';
    }

    if (!formData.birthDate) {
      newErrors.birthDate = 'Data de nascimento é obrigatória';
    } else {
      const age = calculateAge(formData.birthDate);
      if (age < 16) {
        newErrors.birthDate = 'Idade mínima é 16 anos';
      }
    }

    if (!formData.cep.trim()) {
      newErrors.cep = 'CEP é obrigatório';
    }

    if (!formData.address.trim()) {
      newErrors.address = 'Endereço é obrigatório';
    }

    if (!formData.number.trim()) {
      newErrors.number = 'Número é obrigatório';
    }

    if (!formData.neighborhood.trim()) {
      newErrors.neighborhood = 'Bairro é obrigatório';
    }

    if (!formData.city.trim()) {
      newErrors.city = 'Cidade é obrigatória';
    }

    if (!formData.state.trim()) {
      newErrors.state = 'Estado é obrigatório';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle input changes
  const handleChange = (field) => (event) => {
    let value = event.target.value;

    // Formatações específicas
    if (field === 'name') {
      value = capitalizeName(value);
    } else if (field === 'cpf') {
      value = formatCPF(value);
    } else if (field === 'phone' || field === 'whatsapp') {
      value = formatPhone(value);
    }

    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Limpar erro do campo
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  // Buscar endereço por CEP
  const handleCEPSearch = async () => {
    if (!formData.cep || formData.cep.length < 8) {
      return;
    }

    setAddressLoading(true);
    try {
      const addressData = await searchAddressByCEP(formData.cep);
      
      if (addressData) {
        setFormData(prev => ({
          ...prev,
          address: addressData.logradouro || '',
          neighborhood: addressData.bairro || '',
          city: addressData.localidade || '',
          state: addressData.uf || ''
        }));
      }
    } catch (error) {
      console.error('Erro ao buscar CEP:', error);
    } finally {
      setAddressLoading(false);
    }
  };

  // Adicionar tag
  const handleAddTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  // Remover tag
  const handleRemoveTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  // Submeter formulário
  const handleSubmit = () => {
    if (validateForm()) {
      const dataToSave = {
        ...formData,
        birthDate: formData.birthDate ? formData.birthDate.toISOString() : null,
        age: formData.birthDate ? calculateAge(formData.birthDate) : null
      };
      
      onSave(dataToSave);
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={ptBR}>
      <>
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={1}>
            <Person color="primary" />
            <Typography variant="h6">
              {supporter ? 'Editar Apoiador' : 'Novo Apoiador'}
            </Typography>
          </Box>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 3 }}>
          <Stack spacing={3}>
            {/* Dados Pessoais */}
            <Card elevation={2}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={1} mb={2}>
                  <Person color="primary" />
                  <Typography variant="h6" color="primary">
                    Dados Pessoais
                  </Typography>
                </Box>
                <Grid container spacing={2}>

            <Grid item xs={12} md={8}>
              <TextField
                fullWidth
                label="Nome Completo"
                value={formData.name}
                onChange={handleChange('name')}
                error={!!errors.name}
                helperText={errors.name}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Person />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>

                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="CPF"
                      value={formData.cpf}
                      onChange={handleChange('cpf')}
                      error={!!errors.cpf}
                      helperText={errors.cpf}
                      inputProps={{ maxLength: 14 }}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Badge />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="Email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange('email')}
                      error={!!errors.email}
                      helperText={errors.email}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Email />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <TextField
                      fullWidth
                      label="Telefone"
                      value={formData.phone}
                      onChange={handleChange('phone')}
                      error={!!errors.phone}
                      helperText={errors.phone}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Phone />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} md={3}>
                    <TextField
                      fullWidth
                      label="WhatsApp"
                      value={formData.whatsapp}
                      onChange={handleChange('whatsapp')}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <WhatsApp />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <DatePicker
                      label="Data de Nascimento"
                      value={formData.birthDate}
                      onChange={(newValue) => {
                        setFormData(prev => ({ ...prev, birthDate: newValue }));
                        if (errors.birthDate) {
                          setErrors(prev => ({ ...prev, birthDate: '' }));
                        }
                      }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          fullWidth
                          error={!!errors.birthDate}
                          helperText={errors.birthDate}
                          InputProps={{
                            ...params.InputProps,
                            startAdornment: (
                              <InputAdornment position="start">
                                <Cake />
                              </InputAdornment>
                            ),
                          }}
                        />
                      )}
                      maxDate={new Date()}
                    />
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <FormControl fullWidth>
                      <InputLabel>Gênero</InputLabel>
                      <Select
                        value={formData.gender}
                        onChange={handleChange('gender')}
                        label="Gênero"
                        startAdornment={
                          <InputAdornment position="start">
                            <Wc />
                          </InputAdornment>
                        }
                      >
                        {genderOptions.map(option => (
                          <MenuItem key={option.value} value={option.value}>
                            {option.label}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Profissão"
                      value={formData.profession}
                      onChange={handleChange('profession')}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <Work />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>



            {/* Endereço */}
            <Card elevation={2}>
              <CardContent>
                <Typography variant="h6" gutterBottom color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Home />
                  Endereço
                </Typography>
                
                <Grid container spacing={2}>
                  <Grid item xs={12} md={3}>
                    <TextField
                      fullWidth
                      label="CEP"
                      value={formData.cep}
                      onChange={handleChange('cep')}
                      error={!!errors.cep}
                      helperText={errors.cep}
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton 
                              onClick={handleCEPSearch}
                              disabled={addressLoading}
                            >
                              {addressLoading ? <CircularProgress size={20} /> : <Search />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      label="Endereço"
                      value={formData.address}
                      onChange={handleChange('address')}
                      error={!!errors.address}
                      helperText={errors.address}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <LocationOn />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

            <Grid item xs={12} md={3}>
              <TextField
                fullWidth
                label="Número"
                value={formData.number}
                onChange={handleChange('number')}
                error={!!errors.number}
                helperText={errors.number}
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Complemento"
                value={formData.complement}
                onChange={handleChange('complement')}
              />
            </Grid>

                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Bairro"
                      value={formData.neighborhood}
                      onChange={handleChange('neighborhood')}
                      error={!!errors.neighborhood}
                      helperText={errors.neighborhood}
                    />
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Cidade"
                      value={formData.city}
                      onChange={handleChange('city')}
                      error={!!errors.city}
                      helperText={errors.city}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <LocationCity />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>

                  <Grid item xs={12} md={2}>
                    <TextField
                      fullWidth
                      label="Estado"
                      value={formData.state}
                      onChange={handleChange('state')}
                      error={!!errors.state}
                      helperText={errors.state}
                      inputProps={{ maxLength: 2 }}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* Dados Eleitorais */}
            <Card elevation={2}>
              <CardContent>
                <Typography variant="h6" gutterBottom color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <HowToVote />
                  Dados Eleitorais
                </Typography>
                
                <Grid container spacing={2}>
                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Zona Eleitoral"
                      value={formData.zone}
                      onChange={handleChange('zone')}
                    />
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Seção Eleitoral"
                      value={formData.section}
                      onChange={handleChange('section')}
                    />
                  </Grid>

                  <Grid item xs={12} md={4}>
                    <TextField
                      fullWidth
                      label="Título de Eleitor"
                      value={formData.title}
                      onChange={handleChange('title')}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* Tags e Observações */}
            <Card elevation={2}>
              <CardContent>
                <Typography variant="h6" gutterBottom color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Tag />
                  Tags e Observações
                </Typography>
                
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <Box display="flex" gap={1} mb={2}>
                      <TextField
                        label="Nova Tag"
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            handleAddTag();
                          }
                        }}
                        size="small"
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <Tag />
                            </InputAdornment>
                          ),
                        }}
                      />
                      <Button 
                        variant="outlined" 
                        onClick={handleAddTag}
                        disabled={!newTag.trim()}
                        startIcon={<Add />}
                      >
                        Adicionar
                      </Button>
                    </Box>
                    
                    <Box display="flex" flexWrap="wrap" gap={1} mb={2}>
                      {formData.tags.map((tag, index) => (
                        <Chip
                          key={index}
                          label={tag}
                          onDelete={() => handleRemoveTag(tag)}
                          color="primary"
                          variant="outlined"
                          deleteIcon={<Delete />}
                        />
                      ))}
                    </Box>
                  </Grid>

                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Observações"
                      value={formData.observations}
                      onChange={handleChange('observations')}
                      multiline
                      rows={3}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start" sx={{ alignSelf: 'flex-start', mt: 1 }}>
                            <Notes />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* Configurações */}
            <Card elevation={2}>
              <CardContent>
                <Typography variant="h6" gutterBottom color="primary" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Settings />
                  Configurações
                </Typography>
                
                <Box display="flex" flexDirection="column" gap={1}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={formData.hasWhatsApp}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          hasWhatsApp: e.target.checked 
                        }))}
                      />
                    }
                    label="Possui WhatsApp"
                  />
                  
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={formData.acceptsContact}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          acceptsContact: e.target.checked 
                        }))}
                      />
                    }
                    label="Aceita contato"
                  />
                  
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={formData.isActive}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          isActive: e.target.checked 
                        }))}
                      />
                    }
                    label="Ativo"
                  />
                </Box>
              </CardContent>
            </Card>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button 
            onClick={onCancel} 
            startIcon={<Cancel />}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit} 
            variant="contained" 
            startIcon={loading ? <CircularProgress size={20} /> : <Save />}
            disabled={loading}
          >
            {loading ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogActions>
      </>
    </LocalizationProvider>
  );
};

export default SupporterForm;