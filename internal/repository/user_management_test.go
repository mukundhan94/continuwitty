package repository

import (
	"testing"

	"engram/internal/models"
)

func TestAdministratorRemovalPolicy(t *testing.T) {
	inactive := false
	viewer := models.UserRoleViewer
	admin := models.UserRoleAdmin
	for _, tc := range []struct {
		current models.UserAuthRecord
		input   UserUpdateInput
		want    bool
	}{
		{models.UserAuthRecord{Role: admin, IsActive: true}, UserUpdateInput{IsActive: &inactive}, true},
		{models.UserAuthRecord{Role: admin, IsActive: true}, UserUpdateInput{Role: &viewer}, true},
		{models.UserAuthRecord{Role: admin, IsActive: true}, UserUpdateInput{Role: &admin}, false},
		{models.UserAuthRecord{Role: viewer, IsActive: true}, UserUpdateInput{IsActive: &inactive}, false},
		{models.UserAuthRecord{Role: admin, IsActive: false}, UserUpdateInput{Role: &viewer}, false},
	} {
		if removesActiveAdministrator(tc.current, tc.input) != tc.want {
			t.Fatalf("unexpected policy result: %+v", tc)
		}
	}
}
