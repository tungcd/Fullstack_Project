import { Skeleton, Box, Grid, Card, CardContent } from "@mui/material";

export const DashboardSkeleton = () => {
  return (
    <Box sx={{ mt: 2, mb: 4 }}>
      <Skeleton variant="text" width={200} height={48} sx={{ mb: 3 }} />

      {/* Stats Cards Skeleton */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {[1, 2, 3, 4].map((i) => (
          <Grid item xs={12} sm={6} md={3} key={i}>
            <Card>
              <CardContent>
                <Skeleton variant="text" width={120} />
                <Skeleton variant="text" width={80} height={48} />
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Charts Skeleton */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Skeleton variant="text" width={150} />
              <Skeleton variant="rectangular" height={300} sx={{ mt: 2 }} />
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Skeleton variant="text" width={150} />
              <Skeleton variant="rectangular" height={300} sx={{ mt: 2 }} />
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Skeleton variant="text" width={150} />
              <Skeleton variant="rectangular" height={300} sx={{ mt: 2 }} />
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Skeleton variant="text" width={150} />
              <Skeleton variant="rectangular" height={300} sx={{ mt: 2 }} />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export const TaskListSkeleton = () => {
  return (
    <Box sx={{ mt: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Card key={i} sx={{ mb: 2 }}>
          <CardContent>
            <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
              <Skeleton
                variant="circular"
                width={40}
                height={40}
                sx={{ mr: 2 }}
              />
              <Box sx={{ flex: 1 }}>
                <Skeleton variant="text" width="60%" />
                <Skeleton variant="text" width="40%" />
              </Box>
            </Box>
            <Skeleton variant="rectangular" height={60} />
          </CardContent>
        </Card>
      ))}
    </Box>
  );
};

export const TableSkeleton = ({ rows = 5, columns = 4 }) => {
  return (
    <Box sx={{ mt: 2 }}>
      <Skeleton variant="rectangular" height={56} sx={{ mb: 1 }} />
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <Box key={rowIndex} sx={{ display: "flex", gap: 2, mb: 1 }}>
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton
              key={colIndex}
              variant="text"
              sx={{ flex: 1 }}
              height={48}
            />
          ))}
        </Box>
      ))}
    </Box>
  );
};
