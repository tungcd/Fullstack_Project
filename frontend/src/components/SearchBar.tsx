import React, { useState, useCallback } from "react";
import {
  Box,
  TextField,
  InputAdornment,
  IconButton,
  Autocomplete,
  Paper,
} from "@mui/material";
import { Search, Clear } from "@mui/icons-material";
import { debounce } from "lodash";

interface SearchBarProps {
  onSearch: (query: string) => void;
  placeholder?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  onSearch,
  placeholder = "Search tasks...",
}) => {
  const [searchValue, setSearchValue] = useState("");
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    const saved = localStorage.getItem("recentSearches");
    return saved ? JSON.parse(saved) : [];
  });

  // Debounced search to avoid too many API calls
  const debouncedSearch = useCallback(
    debounce((value: string) => {
      onSearch(value);
      if (value && !recentSearches.includes(value)) {
        const updated = [value, ...recentSearches].slice(0, 5);
        setRecentSearches(updated);
        localStorage.setItem("recentSearches", JSON.stringify(updated));
      }
    }, 300),
    [onSearch, recentSearches]
  );

  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    debouncedSearch(value);
  };

  const handleClear = () => {
    setSearchValue("");
    onSearch("");
  };

  return (
    <Box sx={{ width: "100%", maxWidth: 600 }}>
      <Autocomplete
        freeSolo
        options={recentSearches}
        value={searchValue}
        onChange={(_, newValue) => {
          if (newValue) {
            handleSearchChange(newValue);
          }
        }}
        onInputChange={(_, newValue) => {
          handleSearchChange(newValue);
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            placeholder={placeholder}
            size="small"
            InputProps={{
              ...params.InputProps,
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
              endAdornment: (
                <>
                  {searchValue && (
                    <InputAdornment position="end">
                      <IconButton size="small" onClick={handleClear}>
                        <Clear />
                      </IconButton>
                    </InputAdornment>
                  )}
                  {params.InputProps.endAdornment}
                </>
              ),
            }}
          />
        )}
        renderOption={(props, option) => (
          <li {...props}>
            <Box sx={{ display: "flex", alignItems: "center", width: "100%" }}>
              <Search sx={{ mr: 1, color: "text.secondary", fontSize: 20 }} />
              <span>{option}</span>
            </Box>
          </li>
        )}
        PaperComponent={(props) => <Paper {...props} elevation={3} />}
      />
    </Box>
  );
};
