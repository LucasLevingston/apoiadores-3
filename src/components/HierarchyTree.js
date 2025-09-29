import {
  Box,
  Typography,
  Card,
  CardContent,
  Avatar,
  Chip,
  useTheme
} from '@mui/material';
import {
  Person as PersonIcon,
  Star as StarIcon,
  Group as GroupIcon
} from '@mui/icons-material';

const HierarchyTree = ({ hierarchyData, loading }) => {
  const theme = useTheme();

  if (loading) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: 200,
        color: 'text.secondary'
      }}>
        <Typography>Carregando hierarquia...</Typography>
      </Box>
    );
  }

  if (!hierarchyData) {
    return (
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: 200,
        color: 'text.secondary'
      }}>
        <Typography>Nenhum dado de hierarquia disponível</Typography>
      </Box>
    );
  }

  const getRoleColor = (role) => {
    const roleColors = {
      'Principal': '#FF6B35',
      'Coordenador Geral': '#118AB2',
      'Coordenador Regional': '#87CEEB',
      'Líder': '#06D6A0',
      'Apoiador': '#708090'
    };
    return roleColors[role] || '#708090';
  };

  const getRoleIcon = (role, isRoot = false) => {
    if (isRoot || role === 'Principal') return <StarIcon />;
    if (role === 'Coordenador Geral' || role === 'Coordenador Regional') return <GroupIcon />;
    return <PersonIcon />;
  };

  const renderOrgChart = (node, level = 0, isRoot = false) => {
    if (!node) return null;

    const children = node.children || node.subordinates || [];
    const hasChildren = children.length > 0;
    const roleColor = getRoleColor(node.hierarchicalRole);

    return (
      <Box key={node.id} sx={{ 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center',
        position: 'relative',
        mb: 3
      }}>
        {}
        <Card 
          elevation={isRoot ? 8 : 4}
          sx={{ 
            minWidth: 240,
            maxWidth: 280,
            background: isRoot 
              ? `linear-gradient(135deg, ${roleColor}15, ${roleColor}05)`
              : 'background.paper',
            border: `2px solid ${roleColor}`,
            borderRadius: 3,
            transition: 'all 0.3s ease',
            '&:hover': {
              transform: 'translateY(-2px)',
              boxShadow: theme.shadows[8]
            }
          }}
        >
          <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
            {}
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
              <Avatar 
                sx={{ 
                  bgcolor: roleColor,
                  width: 40,
                  height: 40,
                  mr: 1.5
                }}
              >
                {getRoleIcon(node.hierarchicalRole, isRoot)}
              </Avatar>
              <Box sx={{ flex: 1 }}>
                <Typography 
                  variant="h6" 
                  sx={{ 
                    fontWeight: 600,
                    fontSize: '1.1rem',
                    lineHeight: 1.2,
                    mb: 0.5
                  }}
                >
                  {node.name}
                </Typography>
                <Chip
                  label={node.hierarchicalRole || 'Apoiador'}
                  size="small"
                  sx={{
                    bgcolor: `${roleColor}20`,
                    color: roleColor,
                    fontWeight: 500,
                    fontSize: '0.75rem'
                  }}
                />
              </Box>
            </Box>

            {}
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: roleColor }}>
                  {node.totalSubordinates || 0}
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>

        {}
        {hasChildren && (
          <Box sx={{ position: 'relative', mt: 2, mb: 2 }}>
            {}
            <Box
              sx={{
                width: 2,
                height: 30,
                bgcolor: roleColor,
                mx: 'auto',
                opacity: 0.6
              }}
            />
            
            {}
            {children.length > 1 && (
              <Box
                sx={{
                  position: 'absolute',
                  top: 30,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: Math.max(children.length * 200, 300),
                  height: 2,
                  bgcolor: roleColor,
                  opacity: 0.4
                }}
              />
            )}
          </Box>
        )}

        {}
        {hasChildren && (
          <Box sx={{ 
            display: 'flex', 
            flexWrap: 'wrap',
            gap: 4,
            justifyContent: 'center',
            alignItems: 'flex-start',
            position: 'relative'
          }}>
            {children.map((child, index) => (
              <Box key={child.id} sx={{ position: 'relative' }}>
                {}
                {children.length > 1 && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: -32,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: 2,
                      height: 32,
                      bgcolor: roleColor,
                      opacity: 0.4,
                      zIndex: 1
                    }}
                  />
                )}
                {renderOrgChart(child, level + 1, false)}
              </Box>
            ))}
          </Box>
        )}
      </Box>
    );
  };

  return (
    <Box 
      sx={{ 
        p: 3,
        minHeight: 400,
        backgroundColor: theme.palette.background.default,
        borderRadius: 2,
        overflow: 'auto'
      }}
    >
      <Typography 
        variant="h5" 
        sx={{ 
          textAlign: 'center', 
          mb: 4, 
          fontWeight: 600,
          color: 'primary.main'
        }}
      >
        Organograma Hierárquico
      </Typography>
      
      {renderOrgChart(hierarchyData, 0, true)}
    </Box>
  );
};

export default HierarchyTree;