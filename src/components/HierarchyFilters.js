import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Switch,
  FormControlLabel,
  Button,
  Chip,
  Collapse,
  IconButton
} from '@mui/material';
import {
  FilterList as FilterIcon,
  Clear as ClearIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon
} from '@mui/icons-material';
import supporterService from '../services/supporterService';

const HierarchyFilters = ({ filters, onFiltersChange, disabled = false }) => {
  const [filterOptions, setFilterOptions] = useState({
    roles: [],
    neighborhoods: [],
    cities: [],
    statuses: []
  });
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    loadFilterOptions();
  }, []);

  const loadFilterOptions = async () => {
    try {
      setLoading(true);
      const options = await supporterService.getFilterOptions();
      setFilterOptions(options);
    } catch (err) {
      console.error('Erro ao carregar opções de filtro:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (field, value) => {
    const newFilters = {
      ...filters,
      [field]: value === '' ? undefined : value
    };
    onFiltersChange(newFilters);
  };

  const clearAllFilters = () => {
    onFiltersChange({});
  };

  const getActiveFiltersCount = () => {
    return Object.values(filters).filter(value => 
      value !== undefined && value !== '' && value !== null
    ).length;
  };

  const getHierarchicalRoleLabel = (role) => {
    const roleLabels = {
      'coordenador_geral': 'Coordenador Geral',
      'coordenador_regional': 'Coordenador Regional',
      'coordenador_local': 'Coordenador Local',
      'lider_comunitario': 'Líder Comunitário',
      'apoiador': 'Apoiador'
    };
    return roleLabels[role] || role;
  };

  const activeFiltersCount = getActiveFiltersCount();

  return (
    <Paper sx={{ p: 2, mb: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <FilterIcon color="primary" />
          <Typography variant="h6">
            Filtros
          </Typography>
          {activeFiltersCount > 0 && (
            <Chip 
              label={`${activeFiltersCount} ativo${activeFiltersCount !== 1 ? 's' : ''}`}
              size="small"
              color="primary"
              variant="outlined"
            />
          )}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {activeFiltersCount > 0 && (
            <Button
              size="small"
              startIcon={<ClearIcon />}
              onClick={clearAllFilters}
              disabled={disabled}
            >
              Limpar
            </Button>
          )}
          <IconButton
            onClick={() => setExpanded(!expanded)}
            disabled={disabled}
          >
            {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          </IconButton>
        </Box>
      </Box>

      <Collapse in={expanded}>
        <Grid container spacing={2}>
          {/* Função */}
          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth disabled={disabled || loading}>
              <InputLabel>Função</InputLabel>
              <Select
                value={filters.role || ''}
                onChange={(e) => handleFilterChange('role', e.target.value)}
                label="Função"
              >
                <MenuItem value="">
                  <em>Todas as funções</em>
                </MenuItem>
                {filterOptions.roles.map((role) => (
                  <MenuItem key={role} value={role}>
                    {getHierarchicalRoleLabel(role)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Bairro */}
          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth disabled={disabled || loading}>
              <InputLabel>Bairro</InputLabel>
              <Select
                value={filters.neighborhood || ''}
                onChange={(e) => handleFilterChange('neighborhood', e.target.value)}
                label="Bairro"
              >
                <MenuItem value="">
                  <em>Todos os bairros</em>
                </MenuItem>
                {filterOptions.neighborhoods.map((neighborhood) => (
                  <MenuItem key={neighborhood} value={neighborhood}>
                    {neighborhood}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Cidade */}
          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth disabled={disabled || loading}>
              <InputLabel>Cidade</InputLabel>
              <Select
                value={filters.city || ''}
                onChange={(e) => handleFilterChange('city', e.target.value)}
                label="Cidade"
              >
                <MenuItem value="">
                  <em>Todas as cidades</em>
                </MenuItem>
                {filterOptions.cities.map((city) => (
                  <MenuItem key={city} value={city}>
                    {city}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Nome */}
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              label="Nome"
              value={filters.name || ''}
              onChange={(e) => handleFilterChange('name', e.target.value)}
              placeholder="Digite parte do nome..."
              disabled={disabled}
            />
          </Grid>

          {/* CPF */}
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              label="CPF"
              value={filters.cpf || ''}
              onChange={(e) => handleFilterChange('cpf', e.target.value)}
              placeholder="Digite parte do CPF..."
              disabled={disabled}
            />
          </Grid>

          {/* Status */}
          <Grid item xs={12} sm={6} md={4}>
            <FormControl fullWidth disabled={disabled || loading}>
              <InputLabel>Status</InputLabel>
              <Select
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                label="Status"
              >
                <MenuItem value="">
                  <em>Todos os status</em>
                </MenuItem>
                {filterOptions.statuses.map((status) => (
                  <MenuItem key={status} value={status}>
                    {status === 'active' ? 'Ativo' : status === 'pending' ? 'Pendente' : status === 'inactive' ? 'Inativo' : status}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Usuários do Sistema */}
          <Grid item xs={12} sm={6} md={4}>
            <FormControlLabel
              control={
                <Switch
                  checked={filters.isSystemUser === true}
                  onChange={(e) => handleFilterChange('isSystemUser', e.target.checked ? true : undefined)}
                  disabled={disabled}
                />
              }
              label="Apenas usuários do sistema"
            />
          </Grid>
        </Grid>

        {activeFiltersCount > 0 && (
          <Box sx={{ mt: 2, p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Filtros ativos:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {filters.role && (
                <Chip
                  label={`Função: ${getHierarchicalRoleLabel(filters.role)}`}
                  size="small"
                  onDelete={() => handleFilterChange('role', '')}
                  disabled={disabled}
                />
              )}
              {filters.neighborhood && (
                <Chip
                  label={`Bairro: ${filters.neighborhood}`}
                  size="small"
                  onDelete={() => handleFilterChange('neighborhood', '')}
                  disabled={disabled}
                />
              )}
              {filters.city && (
                <Chip
                  label={`Cidade: ${filters.city}`}
                  size="small"
                  onDelete={() => handleFilterChange('city', '')}
                  disabled={disabled}
                />
              )}
              {filters.name && (
                <Chip
                  label={`Nome: ${filters.name}`}
                  size="small"
                  onDelete={() => handleFilterChange('name', '')}
                  disabled={disabled}
                />
              )}
              {filters.cpf && (
                <Chip
                  label={`CPF: ${filters.cpf}`}
                  size="small"
                  onDelete={() => handleFilterChange('cpf', '')}
                  disabled={disabled}
                />
              )}
              {filters.status && (
                <Chip
                  label={`Status: ${filters.status === 'active' ? 'Ativo' : filters.status === 'pending' ? 'Pendente' : filters.status === 'inactive' ? 'Inativo' : filters.status}`}
                  size="small"
                  onDelete={() => handleFilterChange('status', '')}
                  disabled={disabled}
                />
              )}
              {filters.isSystemUser && (
                <Chip
                  label="Usuários do sistema"
                  size="small"
                  onDelete={() => handleFilterChange('isSystemUser', undefined)}
                  disabled={disabled}
                />
              )}
            </Box>
          </Box>
        )}
      </Collapse>
    </Paper>
  );
};

export default HierarchyFilters;