import React, { useState } from 'react';
import {
  Box,
  Button,
  Typography,
  Alert,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  Download as DownloadIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
  Warning as WarningIcon
} from '@mui/icons-material';
import toast from 'react-hot-toast';

const CSVUpload = ({ onImport, onCancel }) => {
  const [file, setFile] = useState(null);
  const [csvData, setCsvData] = useState([]);
  const [validationResults, setValidationResults] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState('upload'); // 'upload', 'preview', 'processing', 'complete'

  // Template CSV para download
  const downloadTemplate = () => {
    const csvContent = [
      'nome,cpf,email,telefone,dataNascimento,cep,endereco,numero,complemento,bairro,cidade,funcaoHierarquica',
      'João Silva,12345678901,joao@email.com,11999999999,1985-03-15,01310100,Av. Paulista,1000,Apto 101,Bela Vista,São Paulo,Apoiador',
      'Maria Santos,98765432100,maria@email.com,11888888888,1990-07-22,04038001,Rua Augusta,500,,Vila Madalena,São Paulo,Líder'
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'template_apoiadores.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Função para validar CPF
  const validateCPF = (cpf) => {
    const cleanCPF = cpf.replace(/\D/g, '');
    if (cleanCPF.length !== 11) return false;
    
    // Verificar se todos os dígitos são iguais
    if (/^(\d)\1{10}$/.test(cleanCPF)) return false;
    
    // Validar dígitos verificadores
    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (10 - i);
    }
    let digit1 = 11 - (sum % 11);
    if (digit1 > 9) digit1 = 0;
    
    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(cleanCPF.charAt(i)) * (11 - i);
    }
    let digit2 = 11 - (sum % 11);
    if (digit2 > 9) digit2 = 0;
    
    return digit1 === parseInt(cleanCPF.charAt(9)) && digit2 === parseInt(cleanCPF.charAt(10));
  };

  // Função para validar email
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Função para validar telefone
  const validatePhone = (phone) => {
    const cleanPhone = phone.replace(/\D/g, '');
    return cleanPhone.length >= 10 && cleanPhone.length <= 11;
  };

  // Função para validar data
  const validateDate = (date) => {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) return false;
    const dateObj = new Date(date);
    return dateObj instanceof Date && !isNaN(dateObj);
  };

  // Função para validar CEP
  const validateCEP = (cep) => {
    const cleanCEP = cep.replace(/\D/g, '');
    return cleanCEP.length === 8;
  };

  // Função para validar linha do CSV
  const validateRow = (row, index) => {
    const errors = [];
    const warnings = [];

    // Validações obrigatórias
    if (!row.nome || row.nome.trim().length < 2) {
      errors.push('Nome é obrigatório e deve ter pelo menos 2 caracteres');
    }

    if (!row.cpf || !validateCPF(row.cpf)) {
      errors.push('CPF inválido');
    }

    if (!row.email || !validateEmail(row.email)) {
      errors.push('Email inválido');
    }

    if (!row.telefone || !validatePhone(row.telefone)) {
      errors.push('Telefone inválido');
    }

    // Validações opcionais com warnings
    if (row.dataNascimento && !validateDate(row.dataNascimento)) {
      warnings.push('Data de nascimento inválida');
    }

    if (row.cep && !validateCEP(row.cep)) {
      warnings.push('CEP inválido');
    }

    if (!row.cidade || row.cidade.trim().length < 2) {
      warnings.push('Cidade não informada ou inválida');
    }

    const validRoles = ['Principal', 'Coordenador Geral', 'Coordenador Regional', 'Líder', 'Apoiador'];
    if (!row.funcaoHierarquica || !validRoles.includes(row.funcaoHierarquica)) {
      warnings.push('Função hierárquica inválida, será definida como "Apoiador"');
      row.funcaoHierarquica = 'Apoiador';
    }

    return {
      index: index + 1,
      data: row,
      errors,
      warnings,
      isValid: errors.length === 0
    };
  };

  // Processar arquivo CSV
  const processCSV = (csvText) => {
    const lines = csvText.split('\n').filter(line => line.trim());
    if (lines.length < 2) {
      toast.error('Arquivo CSV deve conter pelo menos um cabeçalho e uma linha de dados');
      return;
    }

    const headers = lines[0].split(',').map(h => h.trim());
    const requiredHeaders = ['nome', 'cpf', 'email', 'telefone'];
    const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));

    if (missingHeaders.length > 0) {
      toast.error(`Cabeçalhos obrigatórios ausentes: ${missingHeaders.join(', ')}`);
      return;
    }

    const data = [];
    const results = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const row = {};
      
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });

      data.push(row);
      results.push(validateRow(row, i - 1));
    }

    setCsvData(data);
    setValidationResults(results);
    setStep('preview');
  };

  // Handle file upload
  const handleFileUpload = (event) => {
    const uploadedFile = event.target.files[0];
    if (!uploadedFile) return;

    if (!uploadedFile.name.endsWith('.csv')) {
      toast.error('Por favor, selecione um arquivo CSV');
      return;
    }

    setFile(uploadedFile);
    const reader = new FileReader();
    reader.onload = (e) => {
      processCSV(e.target.result);
    };
    reader.readAsText(uploadedFile);
  };

  // Processar importação
  const handleImport = async () => {
    const validRows = validationResults.filter(result => result.isValid);
    
    if (validRows.length === 0) {
      toast.error('Nenhum registro válido para importar');
      return;
    }

    setIsProcessing(true);
    setStep('processing');

    try {
      // Simular processamento
      for (let i = 0; i < validRows.length; i++) {
        await new Promise(resolve => setTimeout(resolve, 100)); // Simular delay
      }

      await onImport(validRows.map(r => r.data));
      setStep('complete');
      toast.success(`${validRows.length} apoiadores importados com sucesso!`);
    } catch (error) {
      toast.error('Erro ao importar apoiadores: ' + error.message);
      setStep('preview');
    } finally {
      setIsProcessing(false);
    }
  };

  // Reset do componente
  const handleClose = () => {
    setFile(null);
    setCsvData([]);
    setValidationResults([]);
    setStep('upload');
    setIsProcessing(false);
    onCancel();
  };

  const validCount = validationResults.filter(r => r.isValid).length;
  const errorCount = validationResults.filter(r => !r.isValid).length;

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Button
          startIcon={<DownloadIcon />}
          onClick={downloadTemplate}
          size="small"
          variant="outlined"
        >
          Baixar Template
        </Button>
      </Box>
        {step === 'upload' && (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <input
              accept=".csv"
              style={{ display: 'none' }}
              id="csv-upload"
              type="file"
              onChange={handleFileUpload}
            />
            <label htmlFor="csv-upload">
              <Button
                variant="contained"
                component="span"
                startIcon={<UploadIcon />}
                size="large"
                sx={{ mb: 2 }}
              >
                Selecionar Arquivo CSV
              </Button>
            </label>
            <Typography variant="body2" color="text.secondary">
              Selecione um arquivo CSV com os dados dos apoiadores
            </Typography>
          </Box>
        )}

        {step === 'preview' && (
          <Box>
            <Box sx={{ mb: 2, display: 'flex', gap: 2 }}>
              <Chip
                icon={<SuccessIcon />}
                label={`${validCount} válidos`}
                color="success"
                variant="outlined"
              />
              <Chip
                icon={<ErrorIcon />}
                label={`${errorCount} com erro`}
                color="error"
                variant="outlined"
              />
            </Box>

            <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
              <Table stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell>Linha</TableCell>
                    <TableCell>Nome</TableCell>
                    <TableCell>CPF</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Problemas</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {validationResults.map((result) => (
                    <TableRow key={result.index}>
                      <TableCell>{result.index}</TableCell>
                      <TableCell>{result.data.nome}</TableCell>
                      <TableCell>{result.data.cpf}</TableCell>
                      <TableCell>{result.data.email}</TableCell>
                      <TableCell>
                        {result.isValid ? (
                          <Chip icon={<SuccessIcon />} label="Válido" color="success" size="small" />
                        ) : (
                          <Chip icon={<ErrorIcon />} label="Erro" color="error" size="small" />
                        )}
                      </TableCell>
                      <TableCell>
                        {result.errors.map((error, i) => (
                          <Alert key={i} severity="error" sx={{ mb: 0.5, fontSize: '0.75rem' }}>
                            {error}
                          </Alert>
                        ))}
                        {result.warnings.map((warning, i) => (
                          <Alert key={i} severity="warning" sx={{ mb: 0.5, fontSize: '0.75rem' }}>
                            {warning}
                          </Alert>
                        ))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}

        {step === 'processing' && (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <LinearProgress sx={{ mb: 2 }} />
            <Typography>Processando importação...</Typography>
          </Box>
        )}

        {step === 'complete' && (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <SuccessIcon sx={{ fontSize: 64, color: 'success.main', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              Importação Concluída!
            </Typography>
            <Typography color="text.secondary">
              {validCount} apoiadores foram importados com sucesso.
            </Typography>
          </Box>
        )}

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}>
        <Button onClick={handleClose}>
          {step === 'complete' ? 'Fechar' : 'Cancelar'}
        </Button>
        {step === 'upload' && file && (
          <Button onClick={() => processCSV('')} variant="contained">
            Processar
          </Button>
        )}
        {step === 'preview' && validCount > 0 && (
          <Button
            onClick={handleImport}
            variant="contained"
            disabled={isProcessing}
          >
            Importar {validCount} Apoiadores
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default CSVUpload;