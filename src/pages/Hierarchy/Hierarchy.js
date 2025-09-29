import React, { useState, useCallback } from 'react';
import { 
  Container, 
  Typography, 
  Box, 
  Alert,
  CircularProgress,
  Snackbar
} from '@mui/material';
import SupporterSelector from '../../components/SupporterSelector';
import HierarchyFilters from '../../components/HierarchyFilters';
import HierarchyTree from '../../components/HierarchyTree';
import supporterService, { filterSupportersByPermissions } from '../../services/supporterService';
import { useAuthStore } from '../../stores/authStore';

const Hierarchy = () => {
  const { user } = useAuthStore();
  const [selectedSupporter, setSelectedSupporter] = useState(null);
  const [hierarchyData, setHierarchyData] = useState(null);
  const [filters, setFilters] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadHierarchy = useCallback(async (supporterId, appliedFilters = {}) => {
    if (!supporterId) {
      setHierarchyData(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const hierarchy = await supporterService.buildHierarchyTree(supporterId, appliedFilters);
      setHierarchyData(hierarchy);
    } catch (err) {
      console.error('Erro ao carregar hierarquia:', err);
      setError('Erro ao carregar a hierarquia. Tente novamente.');
      setHierarchyData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSupporterChange = useCallback((supporterId, supporter) => {
    setSelectedSupporter(supporter);
    if (supporter) {
      loadHierarchy(supporter.id, filters);
    } else {
      setHierarchyData(null);
    }
  }, [filters, loadHierarchy]);

  const handleFiltersChange = useCallback((newFilters) => {
    setFilters(newFilters);
    if (selectedSupporter) {
      loadHierarchy(selectedSupporter.id, newFilters);
    }
  }, [selectedSupporter, loadHierarchy]);

  const handleCloseError = () => {
    setError(null);
  };

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Hierarquia de Apoiadores
      </Typography>
      
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Selecione um apoiador para visualizar sua árvore hierárquica completa de subordinados.
      </Typography>

      {/* Seletor de Apoiador */}
      <Box sx={{ mb: 3 }}>
        <SupporterSelector
          selectedSupporterId={selectedSupporter?.id}
          onSupporterChange={handleSupporterChange}
          disabled={loading}
        />
      </Box>

      {/* Filtros */}
      {selectedSupporter && (
        <HierarchyFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          disabled={loading}
        />
      )}

      {/* Indicador de Carregamento */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {/* Árvore Hierárquica */}
      {!loading && (
        <HierarchyTree
          hierarchyData={hierarchyData}
          loading={loading}
        />
      )}

      {/* Mensagem de Erro */}
      <Snackbar
        open={!!error}
        autoHideDuration={6000}
        onClose={handleCloseError}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={handleCloseError} 
          severity="error" 
          sx={{ width: '100%' }}
        >
          {error}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default Hierarchy;