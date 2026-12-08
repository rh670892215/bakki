package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
)

type fakeDB struct{ err error }

func (f fakeDB) Ping(context.Context) error { return f.err }

func TestProbes(t *testing.T) {
	tests := []struct {
		name       string
		method     string
		path       string
		dbErr      error
		wantStatus int
		wantDB     string
	}{
		{"healthz ignores db", http.MethodGet, "/api/healthz", errors.New("down"), http.StatusOK, ""},
		{"readyz db up", http.MethodGet, "/api/readyz", nil, http.StatusOK, "up"},
		{"readyz db down", http.MethodGet, "/api/readyz", errors.New("down"), http.StatusServiceUnavailable, "down"},
		{"method not allowed", http.MethodPost, "/api/healthz", nil, http.StatusMethodNotAllowed, ""},
		{"unknown route", http.MethodGet, "/api/nope", nil, http.StatusNotFound, ""},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			h := New(Deps{DB: fakeDB{err: tt.dbErr}, Version: "test"})
			rec := httptest.NewRecorder()
			h.ServeHTTP(rec, httptest.NewRequest(tt.method, tt.path, nil))

			if rec.Code != tt.wantStatus {
				t.Fatalf("status = %d, want %d", rec.Code, tt.wantStatus)
			}
			if tt.wantDB == "" {
				return
			}
			var body map[string]string
			if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
				t.Fatalf("decode body: %v", err)
			}
			if body["db"] != tt.wantDB || body["version"] != "test" {
				t.Fatalf("body = %v", body)
			}
		})
	}
}
